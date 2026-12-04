package com.agrimarket.enums;

public enum ProductCategory {
    VEGETABLES("Vegetables"),
    FRUITS("Fruits"),
    GRAINS("Grains"),
    SEEDS("Seeds"),
    PULSES("Pulses"),
    DAIRY("Dairy"),
    OTHER("Other");

    private final String label;

    ProductCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
