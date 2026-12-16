import { z } from 'zod';

// Text typed by a person and shown as is: plain text only. Rejecting < and > keeps any HTML tag out.
const NO_HTML = (value: string) => !/[<>]/.test(value);
const noHtmlMessage = (label: string) => `${label} no puede tener los símbolos < ni >`;

// Required text, trimmed.
export const plainText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(max, `${label} no puede superar los ${max} caracteres`)
    .refine(NO_HTML, noHtmlMessage(label));

// Optional text that clears to null when the field is sent empty.
export const optionalPlainText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} no puede superar los ${max} caracteres`)
    .refine(NO_HTML, noHtmlMessage(label))
    .transform((value) => (value === '' ? null : value));
