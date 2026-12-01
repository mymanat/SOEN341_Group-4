export const PAY_FREQUENCIES = {
  hour: "Hourly rate",
  week: "Weekly",
  "2 weeks": "Biweekly",
  month: "Monthly",
  year: "Yearly",
};

export const AMOUNT_PATTERN = String.raw`(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]{1,2})?`;
const savedSalary = new RegExp(`^(?:CAD\\s*|\\$)(${AMOUNT_PATTERN})\\s*/\\s*(hour|week|2 weeks|month|year)$`, "i");

export function parseSalary(salary) {
  const match = savedSalary.exec(salary?.trim() ?? "");
  return match && { amount: match[1], frequency: match[2].toLowerCase() };
}

export function formatSalary(amount, frequency) {
  const [dollars, cents] = amount.replaceAll(",", "").split(".");
  const whole = BigInt(dollars).toLocaleString("en-CA");
  const fraction = Number(cents) ? `.${cents.padEnd(2, "0")}` : "";
  return `CAD ${whole}${fraction} / ${frequency}`;
}

export function displaySalary(salary) {
  const parsed = parseSalary(salary);
  return parsed ? formatSalary(parsed.amount, parsed.frequency) : salary;
}
