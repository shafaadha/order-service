export const formatCurrency = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const initials = (value) => {
  const name = value || "";
  if (!name || typeof name !== "string") return "";
  const words = name.trim().split(/\s+/);

  return (
    (words[0]?.charAt(0).toUpperCase() || "") +
    (words[1]?.charAt(0).toUpperCase() || "")
  );
};
