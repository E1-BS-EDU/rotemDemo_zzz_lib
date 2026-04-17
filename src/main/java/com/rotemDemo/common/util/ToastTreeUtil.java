package com.rotemDemo.common.util;

import java.util.*;

public final class ToastTreeUtil {
	
	private ToastTreeUtil() {}
	
    private static final String CHILDREN_KEY = "_children";

    @SuppressWarnings("unchecked")
    public static List<Map<String, Object>> buildTree(
            List<Map<String, Object>> flatList,
            String idKey,
            String parentKey
    ) {
        if (flatList == null || flatList.isEmpty()) return Collections.emptyList();

        // id -> node
        Map<String, Map<String, Object>> byId = new HashMap<>(flatList.size() * 2);
        for (Map<String, Object> node : flatList) {
            Object id = node.get(idKey);
            if (id != null) byId.put(String.valueOf(id), node);
        }

        List<Map<String, Object>> roots = new ArrayList<>();
        for (Map<String, Object> node : flatList) {
            Object parentIdObj = node.get(parentKey);
            String parentId = parentIdObj == null ? "" : String.valueOf(parentIdObj).trim();

            if (parentId.isEmpty()) {
                roots.add(node);
                continue;
            }

            Map<String, Object> parent = byId.get(parentId);
            if (parent == null) {
                roots.add(node);
                continue;
            }

            List<Map<String, Object>> children =
                    (List<Map<String, Object>>) parent.get(CHILDREN_KEY);

            if (children == null) {
                children = new ArrayList<>();
                parent.put(CHILDREN_KEY, children);
            }

            children.add(node);
        }

        return roots;
    }
}
