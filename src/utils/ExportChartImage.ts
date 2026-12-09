/**
 * Xuất trực tiếp thẻ SVG biểu đồ Recharts trong container thành file hình PNG sắc nét
 */
export function exportChartContainerToPNG(containerEl: HTMLElement | null, filename: string): boolean {
  if (!containerEl) return false;
  const svg = containerEl.querySelector('svg');
  if (!svg) return false;

  const rect = svg.getBoundingClientRect();
  const width = Math.max(800, Math.round(rect.width * 2));
  const height = Math.max(450, Math.round(rect.height * 2));

  const cloned = svg.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(rect.width || 800));
  cloned.setAttribute('height', String(rect.height || 450));

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  img.src = url;
  return true;
}
