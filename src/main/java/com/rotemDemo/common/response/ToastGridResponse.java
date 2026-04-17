package com.rotemDemo.common.response;

import java.util.List;

public class ToastGridResponse<T> {

    private final boolean result;
    private final Data<T> data;

    public ToastGridResponse(boolean result, Data<T> data) {
        this.result = result;
        this.data = data;
    }

    public boolean isResult() {
        return result;
    }

    public Data<T> getData() {
        return data;
    }

    public static class Data<T> {
        private final List<T> contents;
        private final Pagination pagination; // nullable

        public Data(List<T> contents, Pagination pagination) {
            this.contents = contents;
            this.pagination = pagination;
        }

        public List<T> getContents() {
            return contents;
        }

        public Pagination getPagination() {
            return pagination;
        }
    }

    public static class Pagination {
        private final Integer page;     // nullable
        private final int totalCount;

        public Pagination(Integer page, int totalCount) {
            this.page = page;
            this.totalCount = totalCount;
        }

        public Integer getPage() {
            return page;
        }

        public int getTotalCount() {
            return totalCount;
        }
    }

    public static <T> ToastGridResponse<T> of(
            List<T> contents, Integer page, int totalCount) {

        return new ToastGridResponse<>(
                true,
                new Data<>(
                        contents,
                        new Pagination(page, totalCount)
                )
        );
    }
}
