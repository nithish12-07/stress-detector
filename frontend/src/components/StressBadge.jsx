const STYLE_BY_VALUE = {
  '0': 'bg-teal-50 text-teal-700 border-teal-200',
  '1': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  '2': 'bg-purple-50 text-purple-700 border-purple-200',
};

export default function StressBadge({ category, size = 'md' }) {
  const key = String(category ?? '');
  const style = STYLE_BY_VALUE[key] || 'bg-blue-50 text-blue-700 border-blue-200';
  const padding = size === 'lg' ? 'px-4 py-2 text-base' : 'px-3 py-1 text-xs';
  const display = /^[0-9]+$/.test(key) ? `Category ${key}` : key;

  return (
    <span className={`inline-flex items-center rounded-full border font-semibold ${padding} ${style}`}>
      {display}
    </span>
  );
}
