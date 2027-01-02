/** The web a mock Run finds: the same pages answer every search, and only they can be read. */
export const MOCK_PAGES = [
  {
    title: 'Mock field guide',
    url: 'https://example.com/mock-field-guide',
    content: 'A made-up page that stands in for a search result.',
    text: 'This page does not exist. It stands in for a source a real Researcher would read in full.',
  },
  {
    title: 'Mock almanac',
    url: 'https://example.com/mock-almanac',
    content: 'A second made-up page, so a Run has two sources to compare.',
    text: 'This page does not exist either. It agrees with the field guide on every point.',
  },
];

/** What Tavily's Extract answers for `urls`. */
export const extractPages = (urls: string[]) => ({
  results: MOCK_PAGES.filter(({ url }) => urls.includes(url)).map(({ url, text }) => ({
    url,
    raw_content: text,
  })),
  failed_results: urls
    .filter((url) => !MOCK_PAGES.some((page) => page.url === url))
    .map((url) => ({ url, error: 'Not a mock page' })),
});
