import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
});

export const resetPasswordSchema = z
  .object({
    otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72, "Password is too long")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one digit"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const registerSchema = z
  .object({
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(100, "Name is too long"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72, "Password is too long")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one digit"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((value) => !value || /^[6-9]\d{9}$/.test(value), "Enter a valid 10-digit mobile number"),
    role: z.enum(["BUYER", "FARMER"]),
    farmName: z.string().trim().max(120, "Farm name is too long").optional(),
    farmAddress: z.string().trim().max(255, "Farm address is too long").optional(),
    city: z.string().trim().max(80, "City is too long").optional(),
    state: z.string().trim().max(80, "State is too long").optional(),
  })
  .superRefine((value, ctx) => {
    if (value.role === "FARMER" && !value.farmName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["farmName"],
        message: "Farm name is required for farmers",
      });
    }
  });

const imageUrlRule = z
  .string()
  .trim()
  .max(500, "Image URL is too long")
  .optional()
  .refine(
    (value) => !value || /^(https?:\/\/.+|\/uploads\/[A-Za-z0-9._-]+)$/.test(value),
    "Use an http(s) URL or upload an image",
  );

export const productFormSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140, "Title is too long"),
  description: z.string().trim().max(2000, "Description is too long").optional(),
  category: z.enum(["VEGETABLES", "FRUITS", "GRAINS", "SEEDS", "PULSES", "DAIRY", "OTHER"]),
  pricePerUnit: z
    .string()
    .trim()
    .min(1, "Price is required")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) > 0, "Price must be greater than 0")
    .refine((value) => Number(value) <= 1000000, "Price cannot exceed 10,00,000")
    .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), "Use at most 2 decimals"),
  unit: z.enum(["KG", "QUINTAL", "DOZEN", "PIECE", "LITRE", "BUNCH"]),
  stockQuantity: z
    .string()
    .trim()
    .min(1, "Stock is required")
    .refine((value) => /^\d+$/.test(value), "Stock must be a whole number")
    .refine((value) => Number(value) <= 100000, "Stock cannot exceed 1,00,000"),
  harvestLocation: z
    .string()
    .trim()
    .min(1, "Harvest location is required")
    .max(120, "Location is too long"),
  imageUrl: imageUrlRule,
});

export const checkoutSchema = z.object({
  deliveryAddress: z
    .string()
    .trim()
    .min(10, "Address must be at least 10 characters")
    .max(500, "Address is too long"),
  deliveryPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  deliveryNotes: z.string().trim().max(300, "Notes must be at most 300 characters").optional(),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ProductFormValues = z.infer<typeof productFormSchema>;
export type CheckoutValues = z.infer<typeof checkoutSchema>;

export function firstError(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
