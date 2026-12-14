export const toFaDigits = (s) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
export const faNum = (n) => toFaDigits(Math.round(n));
