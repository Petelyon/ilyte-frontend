import { defineConfig } from 'orval';
export default defineConfig({
    api: {
        input: './openapi.json',
        output: {
            target: './src/generated/api.ts',
            schemas: './src/generated',
            client: 'react-query',
            httpClient: 'fetch',
            mode: 'single',
            override: {
                mutator: {
                    path: './src/custom-fetch.ts',
                    name: 'customFetch',
                },
            },
        },
    },
});
