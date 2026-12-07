package com.heroine.ev.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
        boolean success,
        T data,
        String message,
        ApiError error,
        Instant timestamp
) {
    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, data, message, null, Instant.now());
    }

    public static <T> ApiResponse<T> ok(T data) {
        return ok(data, "Success");
    }

    public static ApiResponse<Void> error(String code, String message, List<String> details) {
        return new ApiResponse<>(false, null, null, new ApiError(code, message, details), Instant.now());
    }

    public static ApiResponse<Void> error(String code, String message) {
        return error(code, message, List.of());
    }
}
