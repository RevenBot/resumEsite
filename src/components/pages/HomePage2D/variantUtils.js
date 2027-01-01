export function get2dVariant(search) {
  const params = new URLSearchParams(search);
  const variant = params.get("variant");
  return variant === "actual" || variant === "library" ? variant : null;
}
