export function downloadBlob(filename, blob) {
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(blob);
  anchor.download = filename;
  anchor.href = url;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
