import Table from 'cli-table3';

export function printTable(columns: string[], rows: string[][]): void {
  const table = new Table({
    head: columns,
    style: { head: ['cyan'] },
  });

  for (const row of rows) {
    table.push(row);
  }

  console.log(table.toString());
}

export function printJSON(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max - 3) + '...';
}
