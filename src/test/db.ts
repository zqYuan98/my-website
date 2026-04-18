export function useTestDatabase(name: string) {
  process.env.DATABASE_URL = `./data/${name}.db`;
}
