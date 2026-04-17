package com.rotemDemo.common.util;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

public final class ExcelResponseUtil {

    private ExcelResponseUtil() {
    }

    public static ResponseEntity<byte[]> buildExcelResponse(byte[] bytes, Object fileInfoObj, String defaultFileName) {
        String fileName = resolveFileName(fileInfoObj, defaultFileName);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(fileName, StandardCharsets.UTF_8)
                .build());

        return ResponseEntity.ok().headers(headers).body(bytes);
    }

    @SuppressWarnings("unchecked")
    private static String resolveFileName(Object metaObj, String defaultFileName) {
        String fileName = defaultFileName == null || defaultFileName.isBlank()
                ? "download.xlsx"
                : defaultFileName;

        if (metaObj instanceof Map) {
            Object fn = ((Map<String, Object>) metaObj).get("fileName");
            if (fn != null && !fn.toString().isBlank()) {
                fileName = fn.toString();
            }
        }

        fileName = sanitizeFileName(fileName);
        if (!fileName.toLowerCase().endsWith(".xlsx")) {
            fileName = fileName + ".xlsx";
        }

        return fileName;
    }

    private static String sanitizeFileName(String name) {
        String safe = name == null ? "" : name.trim();
        if (safe.isEmpty())
            return "download";
        // Windows/Unix 모두에서 금지된 문자 제거
        safe = safe.replaceAll("[\\\\/:*?\"<>|]", "_");
        if (safe.length() > 200)
            safe = safe.substring(0, 200);
        if (safe.isBlank())
            safe = "download";
        return safe;
    }
	
	
}
