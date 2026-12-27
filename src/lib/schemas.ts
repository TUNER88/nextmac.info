import { z } from "zod";

export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const ChipSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  cpuCores: z.number().int().positive(),
  gpuCores: z.number().int().positive(),
  memoryBandwidthGBs: z.number().positive(),
  ramOptionsGB: z.array(z.number().int().positive()).min(1),
  geekbenchSingle: z.number().int().positive(),
  geekbenchMulti: z.number().int().positive(),
  geekbenchMetal: z.number().int().positive(),
  maxExternalDisplays: z.number().int().nonnegative(),
});

export const MacCategorySchema = z.enum([
  "macbook-air",
  "macbook-pro",
  "mac-mini",
  "imac",
  "mac-studio",
  "mac-pro",
]);

export const VintageStatusSchema = z.enum(["active", "vintage", "obsolete"]);

export const MacSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  category: MacCategorySchema,
  current: z.boolean(),
  releaseDate: IsoDateSchema,
  releaseHistory: z.array(IsoDateSchema).min(1),
  chipIds: z.array(z.string().min(1)).min(1),
  basePriceUSD: z.number().int().positive(),
  prices: z.object({
    US: z.number().int().positive(),
    DE: z.number().int().positive(),
    UK: z.number().int().positive(),
    CA: z.number().int().positive(),
    AU: z.number().int().positive(),
    JP: z.number().int().positive(),
  }),
  batteryHours: z.number().positive().nullable(),
  ports: z.array(z.string().min(1)).min(1),
  minMacOS: z.string().min(1),
  maxMacOS: z.string().min(1),
  vintageStatus: VintageStatusSchema,
  rumorNote: z.string().optional(),
});

export const QuantizationSchema = z.enum(["Q4_K_M", "Q8_0", "FP16"]);

export const LlmSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  paramsB: z.number().positive(),
  activeParamsB: z.number().positive(),
  isMoE: z.boolean(),
  quantizations: z.object({
    Q4_K_M: z.number().positive(),
    Q8_0: z.number().positive(),
    FP16: z.number().positive(),
  }),
  contextOverheadGB: z.number().nonnegative(),
  ollamaTag: z.string().min(1),
  hfRepo: z.string().min(1),
  updatedAt: IsoDateSchema,
});

export const MacOSVersionSchema = z.object({
  version: z.string().min(1),
  codename: z.string().min(1),
  releaseDate: IsoDateSchema,
  eol: IsoDateSchema.nullable(),
  supported: z.boolean(),
  latest: z.string().optional(),
});

export const ChipsArraySchema = z.array(ChipSchema).min(1);
export const MacsArraySchema = z.array(MacSchema).min(1);
export const LlmsArraySchema = z.array(LlmSchema).min(1);
export const MacOSArraySchema = z.array(MacOSVersionSchema).min(1);

export type Chip = z.infer<typeof ChipSchema>;
export type MacCategory = z.infer<typeof MacCategorySchema>;
export type VintageStatus = z.infer<typeof VintageStatusSchema>;
export type Mac = z.infer<typeof MacSchema>;
export type Quantization = z.infer<typeof QuantizationSchema>;
export type LLM = z.infer<typeof LlmSchema>;
export type MacOSVersion = z.infer<typeof MacOSVersionSchema>;

export const MobilePricesSchema = z.object({
  US: z.number().int().positive(),
  DE: z.number().int().positive(),
  UK: z.number().int().positive(),
  CA: z.number().int().positive(),
  AU: z.number().int().positive(),
  JP: z.number().int().positive(),
});

export const IPhoneCategorySchema = z.enum(["pro", "air", "standard", "foldable"]);
export const IPadCategorySchema = z.enum(["ipad-pro", "ipad-air", "ipad", "ipad-mini"]);

const MobileDeviceBaseSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  current: z.boolean(),
  releaseDate: IsoDateSchema,
  releaseHistory: z.array(IsoDateSchema).min(1),
  chipIds: z.array(z.string().min(1)).min(1),
  basePriceUSD: z.number().int().positive(),
  prices: MobilePricesSchema,
  batteryHours: z.number().positive(),
  display: z.string().min(1),
  ports: z.array(z.string().min(1)).min(1),
  ramGB: z.number().int().positive(),
  minOS: z.string().min(1),
  maxOS: z.string().min(1),
  vintageStatus: VintageStatusSchema,
  rumorNote: z.string().optional(),
});

export const IPhoneSchema = MobileDeviceBaseSchema.extend({
  category: IPhoneCategorySchema,
});

export const IPadSchema = MobileDeviceBaseSchema.extend({
  category: IPadCategorySchema,
});

export const IPhonesArraySchema = z.array(IPhoneSchema).min(1);
export const IPadsArraySchema = z.array(IPadSchema).min(1);
export const IOSArraySchema = MacOSArraySchema;
export const IPadOSArraySchema = MacOSArraySchema;

export type IPhone = z.infer<typeof IPhoneSchema>;
export type IPad = z.infer<typeof IPadSchema>;
export type IPhoneCategory = z.infer<typeof IPhoneCategorySchema>;
export type IPadCategory = z.infer<typeof IPadCategorySchema>;
export type MobileOSVersion = MacOSVersion;
