// The page while the first page of a visit reads its data. It stays empty, because the JSON is preloaded and a
// loading message would only flash.
export function PageLoading() {
  return <div aria-busy="true" />;
}
