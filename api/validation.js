function normalizeItemName(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const name = value.trim();
  return name.length > 0 && name.length <= 200 ? name : null;
}

module.exports = { normalizeItemName };
