import { FS } from '@robert.tools/fs';

import type {
    CHECK_RESULT,
    CHECKS,
    REPO,
    OPTS,
    OBJECT,
    CACHE_ITEM,
    CONTENT_ITEM,
    RESULT_ITEMS,
    CONFIGS,
    DIFF_STATS,
} from './types';
import { getResponse } from '@robert.tools/http';
import { compare } from '@robert.tools/compare';
import { LOG } from '@robert.tools/log';
import { _isJSON, getValue } from './utils/utils';

/**
 * 🎯 Get the raw URL of a file in a GitHub repository
 * @param {REPO} repo ➡️ the repository information
 * @returns {string} 📤 the raw URL of the file in the repository
 */
export const getRawUrl = (repo: REPO, path: string): string => {
    const host = 'https://raw.githubusercontent.com'; // TODO: extract to github
    return `${host}/${repo.owner}/${repo.repo}/${repo.branch}/${path}`;
};

/**
 * 🎯 Get the content of a file locally or in a GitHub repository with caching support
 * @param {string} path ➡️ the file path to get the content from
 * @param {OPTS} [opts] ➡️ optional parameters (e.g. repo, cache)
 * @returns {CONTENT_ITEM} 📤 the content and existence status of the file
 */
export const getContent = (path: string, opts: OPTS = {}): CONTENT_ITEM => {
    const repo = opts.repo ?? undefined;
    let content: string = '';
    let exists = true;
    const cacheID = `${repo?.owner ?? ''}/${repo?.repo ?? ''}/${repo?.branch ?? ''}/${path}`;
    if (opts.cache && opts.cache[cacheID]) {
        content = opts.cache[cacheID].content;
        exists = opts.cache[cacheID].exists;
    } else if (repo) {
        const url = getRawUrl(repo, path);
        const response = getResponse(url);
        if (response.status !== '200') {
            content = '';
            exists = false;
        } else {
            content = response.content;
            exists = true;
        }
    } else if (FS.exists(path)) {
        content = FS.readFile(path) as string;
    } else {
        exists = false;
    }
    // cache value
    if (opts.cache) {
        opts.cache[cacheID] = { content, exists };
    }
    return { content, exists };
};

/**
 * 🎯 Check if a file exists locally or in a GitHub repository
 * @param {string} path ➡️ the file path to check
 * @param {OPTS} [opts] ➡️ optional parameters (e.g. repo)
 * @returns {boolean} 📤 true if the file exists, false otherwise
 */
export const fileExists = (path: string, opts: OPTS = {}) => {
    return getContent(path, opts).exists;
};

/**
 * 🎯 Check if a file contains a specific string locally or in a GitHub repository
 * @param {string} path ➡️ the file path to check
 * @param {string} search ➡️ the content to search for in the file
 * @param {OPTS} [opts] ➡️ optional parameters (e.g. repo)
 * @returns {boolean} 📤 true if the file contains the content, false otherwise
 */
export const fileContains = (
    path: string,
    search: string | OBJECT | string[],
    opts: OPTS = {}
) => {
    const caseSensitive = opts.caseSensitive ?? true;
    let content = getContent(path, opts).content;
    const isJSON = _isJSON(search);
    if (isJSON) {
        try {
            const json = JSON.parse(content);
            const jsonContent = opts.base ? json[opts.base] : json;
            const contains = compare(jsonContent, search, { equal: false });
            if (opts.inverted) {
                return !contains;
            }
            return contains;
        } catch (e: any) {
            LOG.WARN(`Failed to parse JSON file: ${path}, error: ${e.message}`);
        }
    } else if (Array.isArray(search) === true) {
        const expected = opts.inverted ? false : true;
        let isValid = true;
        for (const item of search) {
            if (content.includes(item) !== expected) {
                isValid = false;
                break;
            }
        }
        return isValid;
    } else {
        if (!caseSensitive) {
            search = (search as string).toLowerCase();
            content = content.toLowerCase();
        }
        const contains = content.includes(search as string);
        if (opts.inverted) {
            return !contains;
        }
        return contains;
    }
    return false;
};
export const mergeOpts = (localOpts: OPTS, globalOpts: OPTS) => {
    return {
        ...globalOpts,
        ...localOpts,
    };
};

/**
 * 🎯 Run a series of checks on files, either locally or in a GitHub repository
 * @param {CHECKS} checks ➡️ the checks to run on the files
 * @param {OPTS} [opts] ➡️ optional parameters (e.g. repo)
 * @returns {CHECK_RESULT} 📤 the result of the checks
 */
export const runCheck = (checks: CHECKS, opts: OPTS = {}): CHECK_RESULT => {
    const result: CHECK_RESULT = {};
    const cache: Record<string, CACHE_ITEM> = {};
    opts['cache'] = cache;
    for (const filePath in checks) {
        result[filePath] = {};
        const tests = checks[filePath];
        for (const testID in tests) {
            const test = tests[testID];
            const value = test.value;
            const _opts = mergeOpts(test.opts ?? {}, opts); // override default opts with test-specific opts if available
            switch (test.type) {
                case 'exists':
                    const validExists = fileExists(filePath, _opts) === value;
                    result[filePath][testID] = validExists;
                    break;
                case 'contains':
                    const validContains = fileContains(filePath, value, _opts);
                    result[filePath][testID] = validContains;
                    break;
            }
        }
    }
    return result;
};

/**
 * 🎯 Get the differences between remote and local check results
 * @param {CHECKS} CHECKS ➡️ the checks to compare
 * @param {RESULT_ITEMS} results ➡️ the results of the checks
 * @param {CONFIGS} config ➡️ the configuration for remote and local sources
 * @returns {DIFF_STATS} 📤 the statistics of differences and matches
 */
export const getDiffs = (
    CHECKS: CHECKS,
    results: RESULT_ITEMS,
    config: CONFIGS
): DIFF_STATS => {
    const stats: DIFF_STATS = { diffs: {}, ok: {} };
    for (const file in CHECKS) {
        const remoteResult = results.remote[file];
        const localResult = results.local[file];
        const remoteFileValue = getContent(file, config.remote).content;
        const localFileValue = getContent(file, config.local).content;
        for (const id in remoteResult) {
            const uuid = `${file}:${id}`;
            const remote = remoteResult[id];
            const local = localResult[id];
            const check = CHECKS[file][id];
            if (!check) {
                LOG.WARN(`[${file}] Check not found: ${id}`);
                continue; // Skip this iteration if check is not found
            }
            const expected = check.value;
            const remoteValue = getValue(check, remoteFileValue);
            const localValue = getValue(check, localFileValue);
            const type = remote !== local ? 'diffs' : 'ok';
            stats[type][uuid] = {
                remote,
                local,
                file,
                id,
                expected,
                remoteValue,
                localValue,
            };
        }
    }
    return stats;
};

export type {
    REPO,
    CHECKS,
    CHECK_RESULT,
    CHECK_ITEM,
    DIFF_STATS,
    RESULT_ITEMS,
    CONFIGS,
} from './types';
