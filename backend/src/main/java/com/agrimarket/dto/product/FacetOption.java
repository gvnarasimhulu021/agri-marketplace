package com.agrimarket.dto.product;

/**
 * Option shown in a filter dropdown, with the number of matching products.
 */
public record FacetOption(String value, String label, long count) {
}
