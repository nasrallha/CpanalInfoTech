"use server";
import { runAction } from "@/lib/action";
import {
  addUnitsSchema,
  createUnitTemplateSchema,
  idSchema,
  updateUnitTemplateSchema,
} from "@/validations/schemas";
import {
  addUnitsToCompanies,
  createUnitTemplate,
  deleteUnitTemplate,
  updateUnitTemplate,
} from "@/services/unit-template.service";

// قوالب الوحدات
const PERM = "unitTemplates.manage";
const opts = { permission: PERM, refresh: true };

export const createUnitTemplateAction = async (input) =>
  runAction(
    createUnitTemplateSchema,
    input,
    (d, u) => createUnitTemplate(d, u),
    opts,
  );
export const updateUnitTemplateAction = async (input) =>
  runAction(
    updateUnitTemplateSchema,
    input,
    (d, u) => updateUnitTemplate(d, u),
    opts,
  );
export const deleteUnitTemplateAction = async (input) =>
  runAction(idSchema, input, (d, u) => deleteUnitTemplate(d.id, u), opts);

// إضافة وحدات مختارة لشركات مختارة
export const addUnitsToCompaniesAction = async (input) =>
  runAction(addUnitsSchema, input, (d, u) => addUnitsToCompanies(d, u), {
    permission: PERM,
  });
