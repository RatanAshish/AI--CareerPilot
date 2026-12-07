package com.careerpilot.jobs;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

import com.careerpilot.auth.AuthService;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private static final Set<String> VALID_COUNTRIES = Set.of("in", "us", "gb", "ca", "de", "au", "sg");
    private static final long CACHE_TTL_MS = 15 * 60 * 1000L; // 15 minutes

    private final AuthService authService;
    private final SavedJobRepository savedJobRepository;
    private final RestClient restClient;
    private final Map<String, CacheEntry> jobCache = new ConcurrentHashMap<>();

    @Value("${adzuna.app.id:}")
    private String adzunaAppId;

    @Value("${adzuna.app.key:}")
    private String adzunaAppKey;

    public static class JobItem {
        public String externalJobId;
        public String title;
        public String company;
        public String location;
        public String jobType;
        public String tags;
        public String applyUrl;
        public String source;
        public String salary;
        public String description;
        public boolean recommended;
    }

    private static class CacheEntry {
        final List<JobItem> jobs;
        final long fetchedAt;

        CacheEntry(List<JobItem> jobs) {
            this.jobs = jobs;
            this.fetchedAt = System.currentTimeMillis();
        }
    }

    public JobController(
            AuthService authService,
            SavedJobRepository savedJobRepository) {
        this.authService = authService;
        this.savedJobRepository = savedJobRepository;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4_000);
        factory.setReadTimeout(8_000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    @GetMapping
    public ResponseEntity<?> getJobs(
            @RequestParam(value = "search", required = false, defaultValue = "") String search,
            @RequestParam(value = "country", required = false, defaultValue = "in") String country,
            @RequestParam(value = "location", required = false, defaultValue = "") String location,
            @RequestParam(value = "type", required = false, defaultValue = "All") String type) {

        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        var user = authService.getUserByEmail(email);

        String userSkills = user.getSkills() != null ? user.getSkills() : "";
        String userRole = user.getTargetRole() != null ? user.getTargetRole() : "";
        String userProfileText = (userSkills + " " + userRole).toLowerCase();

        String query = search.trim().isEmpty()
                ? extractPrimaryKeyword(userSkills, userRole)
                : search.trim();

        String countryCode = country.trim().toLowerCase();
        String city = location.trim();

        String cacheKey = countryCode + "|" + query.toLowerCase() + "|" + city.toLowerCase();
        List<JobItem> fetchedJobs = getCachedJobs(cacheKey);

        if (fetchedJobs == null) {
            if (!countryCode.equals("remote")
                    && VALID_COUNTRIES.contains(countryCode)
                    && adzunaAppId != null && !adzunaAppId.isBlank()
                    && adzunaAppKey != null && !adzunaAppKey.isBlank()) {
                fetchedJobs = fetchAdzunaJobs(countryCode, query, city);
            } else {
                fetchedJobs = fetchRemotiveJobs(query, 20);
            }

            if (fetchedJobs.isEmpty()) {
                fetchedJobs = fetchRemotiveJobs(query, 20);
            }
            if (fetchedJobs.isEmpty()) {
                fetchedJobs = fetchRemotiveJobs("software", 20);
            }

            jobCache.put(cacheKey, new CacheEntry(fetchedJobs));
        }

        String typeFilter = type.trim().toLowerCase();
        List<JobItem> filtered = new ArrayList<>();

        for (JobItem job : fetchedJobs) {
            String jobTypeLower = job.jobType.toLowerCase();
            String locationLower = job.location.toLowerCase();

            boolean matchesType = typeFilter.equals("all")
                    || jobTypeLower.contains(typeFilter)
                    || (typeFilter.equals("remote") && (locationLower.contains("remote") || locationLower.contains("worldwide")));

            if (matchesType) {
                JobItem copy = copyJob(job);
                copy.recommended = isProfileMatch(userProfileText, (copy.title + " " + copy.tags).toLowerCase());
                filtered.add(copy);
            }
        }

        filtered.sort((a, b) -> Boolean.compare(b.recommended, a.recommended));

        return ResponseEntity.ok(filtered);
    }

    @GetMapping("/saved")
    public ResponseEntity<?> getSavedJobs() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();

        var saved = savedJobRepository.findByUserEmailOrderBySavedAtDesc(email)
                .stream()
                .map(job -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", job.getId());
                    row.put("externalJobId", job.getExternalJobId());
                    row.put("title", job.getTitle());
                    row.put("company", job.getCompany());
                    row.put("location", job.getLocation());
                    row.put("jobType", job.getJobType());
                    row.put("applyUrl", job.getApplyUrl());
                    row.put("status", job.getStatus());
                    row.put("savedAt", job.getSavedAt());
                    return row;
                })
                .toList();

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/save")
    public ResponseEntity<?> saveJob(@RequestBody Map<String, String> request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        var user = authService.getUserByEmail(email);

        String externalJobId = request.getOrDefault("externalJobId", "").trim();
        if (externalJobId.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Job ID is required."));
        }

        var existing = savedJobRepository.findByExternalJobIdAndUserEmail(externalJobId, email);
        if (existing.isPresent()) {
            return ResponseEntity.ok(Map.of(
                    "message", "Job already saved",
                    "id", existing.get().getId()
            ));
        }

        SavedJob job = new SavedJob();
        job.setExternalJobId(externalJobId);
        job.setTitle(request.getOrDefault("title", "Software Role"));
        job.setCompany(request.getOrDefault("company", "Company"));
        job.setLocation(request.getOrDefault("location", "India"));
        job.setJobType(request.getOrDefault("jobType", "Full-time"));
        job.setApplyUrl(request.getOrDefault("applyUrl", "#"));
        job.setStatus("Saved");
        job.setUser(user);

        savedJobRepository.save(job);

        return ResponseEntity.ok(Map.of(
                "message", "Job saved successfully",
                "id", job.getId()
        ));
    }

    @PutMapping("/saved/{id}/status")
    public ResponseEntity<?> updateJobStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {

        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        var record = savedJobRepository.findByIdAndUserEmail(id, email);

        if (record.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        String status = request.getOrDefault("status", "Saved").trim();
        SavedJob job = record.get();
        job.setStatus(status);
        savedJobRepository.save(job);

        return ResponseEntity.ok(Map.of(
                "message", "Status updated",
                "status", job.getStatus()
        ));
    }

    @DeleteMapping("/saved/{id}")
    public ResponseEntity<?> deleteSavedJob(@PathVariable Long id) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        var record = savedJobRepository.findByIdAndUserEmail(id, email);

        if (record.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        savedJobRepository.delete(record.get());
        return ResponseEntity.ok(Map.of("message", "Saved job removed"));
    }

    private List<JobItem> getCachedJobs(String key) {
        CacheEntry entry = jobCache.get(key);
        if (entry == null) return null;
        if (System.currentTimeMillis() - entry.fetchedAt > CACHE_TTL_MS) {
            jobCache.remove(key);
            return null;
        }
        return entry.jobs;
    }

    private List<JobItem> fetchAdzunaJobs(String country, String what, String where) {
        List<JobItem> results = new ArrayList<>();
        try {
            StringBuilder url = new StringBuilder("https://api.adzuna.com/v1/api/jobs/")
                    .append(country)
                    .append("/search/1?app_id=")
                    .append(URLEncoder.encode(adzunaAppId.trim(), StandardCharsets.UTF_8))
                    .append("&app_key=")
                    .append(URLEncoder.encode(adzunaAppKey.trim(), StandardCharsets.UTF_8))
                    .append("&results_per_page=15&what=")
                    .append(URLEncoder.encode(what, StandardCharsets.UTF_8));

            if (where != null && !where.isBlank()) {
                url.append("&where=").append(URLEncoder.encode(where.trim(), StandardCharsets.UTF_8));
            }

           url.append("&content-type=application/json");

            Map<?, ?> response = restClient.get()
                    .uri(java.net.URI.create(url.toString()))
                    .header("Accept", "application/json")
                    .retrieve()
                    .body(Map.class);
            if (response != null && response.get("results") instanceof List<?> jobs) {
                for (Object obj : jobs) {
                    if (obj instanceof Map<?, ?> m) {
                        JobItem item = new JobItem();
                        item.externalJobId = "adzuna-" + country + "-" + m.get("id");
                        item.title = cleanHtml(String.valueOf(m.get("title")));

                        Object compObj = m.get("company");
                        item.company = (compObj instanceof Map<?, ?> cm && cm.get("display_name") != null)
                                ? String.valueOf(cm.get("display_name"))
                                : "Hiring Company";

                        Object locObj = m.get("location");
                        item.location = (locObj instanceof Map<?, ?> lm && lm.get("display_name") != null)
                                ? String.valueOf(lm.get("display_name"))
                                : country.toUpperCase();

                        String contract = m.get("contract_time") != null
                                ? String.valueOf(m.get("contract_time")).replace("_", "-")
                                : "Full-time";
                        item.jobType = contract;

                        Object catObj = m.get("category");
                        item.tags = (catObj instanceof Map<?, ?> catMap && catMap.get("label") != null)
                                ? String.valueOf(catMap.get("label"))
                                : what;

                        item.applyUrl = String.valueOf(m.get("redirect_url"));
                        item.source = "Adzuna (" + country.toUpperCase() + ")";

                        Object salMin = m.get("salary_min");
                        Object salMax = m.get("salary_max");
                        if (salMin != null && salMax != null) {
                            item.salary = Math.round(Double.parseDouble(String.valueOf(salMin)))
                                    + " - " + Math.round(Double.parseDouble(String.valueOf(salMax)));
                        } else {
                            item.salary = "See job posting";
                        }

                        String rawDesc = m.get("description") != null ? String.valueOf(m.get("description")) : "";
                        item.description = cleanHtml(rawDesc);

                        results.add(item);
                    }
                }
            }
            System.out.println("Adzuna (" + country + ") fetched " + results.size() + " jobs for: " + what);
        } catch (Exception ex) {
            System.out.println("Adzuna fetch skipped: " + ex.getMessage());
        }
        return results;
    }

    private List<JobItem> fetchRemotiveJobs(String searchTerm, int limit) {
        List<JobItem> liveJobs = new ArrayList<>();
        try {
            String encoded = URLEncoder.encode(searchTerm, StandardCharsets.UTF_8);
            String url = "https://remotive.com/api/remote-jobs?search=" + encoded + "&limit=" + limit;

            Map<?, ?> response = restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("jobs") instanceof List<?> jobs) {
                for (Object obj : jobs) {
                    if (obj instanceof Map<?, ?> m) {
                        JobItem item = new JobItem();
                        item.externalJobId = "remotive-" + m.get("id");
                        item.title = String.valueOf(m.get("title"));
                        item.company = String.valueOf(m.get("company_name"));
                        item.location = String.valueOf(m.get("candidate_required_location"));

                        String rawType = m.get("job_type") != null ? String.valueOf(m.get("job_type")) : "Full-time";
                        item.jobType = rawType.replace("_", "-");

                        if (m.get("tags") instanceof List<?> tagList && !tagList.isEmpty()) {
                            List<String> tagStrings = new ArrayList<>();
                            for (int i = 0; i < Math.min(tagList.size(), 6); i++) {
                                tagStrings.add(String.valueOf(tagList.get(i)));
                            }
                            item.tags = String.join(", ", tagStrings);
                        } else {
                            item.tags = String.valueOf(m.get("category"));
                        }

                        item.applyUrl = String.valueOf(m.get("url"));
                        item.source = "Remote Worldwide";

                        Object sal = m.get("salary");
                        item.salary = (sal != null && !String.valueOf(sal).isBlank())
                                ? String.valueOf(sal)
                                : "See job posting";

                        String rawDesc = m.get("description") != null ? String.valueOf(m.get("description")) : "";
                        String cleanDesc = cleanHtml(rawDesc);
                        item.description = cleanDesc.length() > 1000
                                ? cleanDesc.substring(0, 1000) + "..."
                                : cleanDesc;

                        liveJobs.add(item);
                    }
                }
            }
        } catch (Exception ignored) {
            // Return empty list cleanly if API fails
        }
        return liveJobs;
    }

    private String cleanHtml(String text) {
        if (text == null) return "";
        return text.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").trim();
    }

    private String extractPrimaryKeyword(String skills, String targetRole) {
        if (skills != null && !skills.isBlank()) {
            String first = skills.split("[,\\s/]+")[0].trim();
            if (first.length() >= 2) return first;
        }
        if (targetRole != null && !targetRole.isBlank()) {
            String first = targetRole.split("[,\\s/]+")[0].trim();
            if (first.length() >= 2) return first;
        }
        return "software";
    }

    private boolean isProfileMatch(String profileText, String jobText) {
        if (profileText.isBlank()) return false;
        String[] tokens = profileText.split("[,\\s/]+");
        for (String token : tokens) {
            if (token.length() >= 2 && jobText.contains(token)) {
                return true;
            }
        }
        return false;
    }

    private JobItem copyJob(JobItem src) {
        JobItem copy = new JobItem();
        copy.externalJobId = src.externalJobId;
        copy.title = src.title;
        copy.company = src.company;
        copy.location = src.location;
        copy.jobType = src.jobType;
        copy.tags = src.tags;
        copy.applyUrl = src.applyUrl;
        copy.source = src.source;
        copy.salary = src.salary;
        copy.description = src.description;
        copy.recommended = src.recommended;
        return copy;
    }
}