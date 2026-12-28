import mock from 'mock-fs';
import {
    fileContains,
    fileExists,
    getRawUrl,
    mergeOpts,
    runCheck,
    getDiffs,
} from './index';
import { spyOnURLs } from '@robert.tools/testing';
import type { REPO } from './types';
import { LOG } from '@robert.tools/log';
import { FS } from '@robert.tools/fs';

// ⚓ CONSTANTS
const repo: REPO = { owner: 'owner', repo: 'repo', branch: 'main' };
const _ = JSON.stringify;
const base = 'deps';

const contentRemote = 'My remote Content from Robert aus berlin Robert Willemelis';
const LOCAL_1 = 'some local Content Robert Willemelis MIT';
const fs = '1.0.2';
const deps = { fs, log: false };
const LOCAL_2 = _({ some: 'local', deps });
const LOCAL_3 = 'some other Content from Robert aus Berlin';
const rawBase = 'https://raw.githubusercontent.com';
const remote1 = `${rawBase}/owner/repo/main/file.txt`;
const remote2 = `${rawBase}/owner/repo/main/foo/other`;
const remote3 = `${rawBase}/owner/repo/main/file.json`;
const mockConfig = {
    [remote1]: { status: 200, content: contentRemote },
    [remote2]: { status: 200, content: contentRemote },
    [remote3]: { status: 200, content: _({ some: 'remote', deps: { fs } }) },
    fallback: { status: 404, content: 'fallback content' },
};
const FILE_1 = 'file.txt';
const FILE_2 = 'file.json';
const FILE_3 = 'foo/other';
const FILE_4 = 'invalid.json';
const LOCAL_FILES = {
    [FILE_1]: LOCAL_1,
    [FILE_2]: LOCAL_2,
    [FILE_3]: LOCAL_3,
    [FILE_4]: 'in valid',
};

describe('✅ getRawUrl()', () => {
    const FN = getRawUrl;
    it('should construct the correct raw URL', () => {
        const repo = { owner: 'owner', repo: 'repo', branch: 'main' };
        const path = 'file.txt';
        const expected = `${rawBase}/owner/repo/main/file.txt`;
        expect(FN(repo, path)).toEqual(expected);
    });
});

describe('✅ fileExists()', () => {
    const FN = fileExists;
    let mockCommand: jest.SpyInstance;
    beforeEach(() => {
        mockCommand = spyOnURLs(mockConfig);
        mock(LOCAL_FILES);
    });
    afterEach(() => {
        mock.restore();
        mockCommand.mockRestore();
    });
    it('should check local files', () => {
        expect(FN('file.txt')).toEqual(true);
        expect(FN('nonexistent.txt')).toEqual(false);
    });
    it('should check remote files', () => {
        const opts = { repo };
        expect(FN('file.txt', opts)).toEqual(true);
        expect(mockCommand).toHaveBeenCalledTimes(1);
        expect(FN('file.txt', opts)).toEqual(true);
        expect(mockCommand).toHaveBeenCalledTimes(2);
        expect(FN('nonexistent.txt', opts)).toEqual(false);
        expect(mockCommand).toHaveBeenCalledTimes(3);
    });
    it('should check remote files with cache', () => {
        const opts = { repo, cache: {} };
        expect(FN('file.txt', opts)).toEqual(true);
        expect(mockCommand).toHaveBeenCalledTimes(1);
        expect(FN('file.txt', opts)).toEqual(true);
        expect(mockCommand).toHaveBeenCalledTimes(1); // should not be called again due to cache
        expect(FN('nonexistent.txt', opts)).toEqual(false);
        expect(mockCommand).toHaveBeenCalledTimes(2);
    });
});
describe('✅ fileContains()', () => {
    const FN = fileContains;
    const repoOpts = { repo };
    const opts = { repo };
    let mockCommand: jest.SpyInstance;
    let spyFS: jest.SpyInstance;
    beforeEach(() => {
        mockCommand = spyOnURLs(mockConfig);
        mock(LOCAL_FILES);
        spyFS = jest.spyOn(FS, 'readFile');
    });
    afterEach(() => {
        mock.restore();
        mockCommand.mockRestore();
        spyFS.mockRestore();
    });
    describe('text', () => {
        it('test remote files without cache', () => {
            expect(FN('file.txt', 'remote', opts)).toEqual(true);
            expect(mockCommand).toHaveBeenCalledTimes(1);
            expect(FN('file.txt', 'remote', opts)).toEqual(true);
            expect(mockCommand).toHaveBeenCalledTimes(2);
        });
        it('test remote files with cache', () => {
            const opts = { repo, cache: {} };
            expect(FN('file.txt', 'remote', opts)).toEqual(true);
            expect(mockCommand).toHaveBeenCalledTimes(1);
            expect(FN('file.txt', 'remote', opts)).toEqual(true);
            expect(mockCommand).toHaveBeenCalledTimes(1); // should not be called again due to cache
        });
        it('test local files', () => {
            const optsIn = { inverted: true };
            const optsCs = { caseSensitive: false };
            expect(FN('file.txt', 'local')).toEqual(true);
            expect(FN('file.txt', ['local', 'some'])).toEqual(true);
            expect(FN('file.txt', ['foo', 'bar'], optsIn)).toEqual(true);
            expect(FN('file.txt', ['Robert Willemelis', 'MIT'])).toEqual(true);
            expect(FN('file.txt', ['foo', 'some'], optsIn)).toEqual(false);
            expect(FN('file.txt', ['local', 'Some'], optsCs)).toEqual(false);
            expect(FN('file.json', 'local')).toEqual(true);
            expect(FN('file.txt', 'remote')).toEqual(false);
            expect(FN('file2.txt', 'local')).toEqual(false);
            expect(FN('foo/other', 'local')).toEqual(false);
            expect(FN('foo/other', 'other')).toEqual(true);
            expect(FN('foo/other', 'remote')).toEqual(false);
            expect(FN('bar/other', 'local')).toEqual(false);
            expect(FN('bar/other', 'local', optsIn)).toEqual(true);
        });
        it('test local files without cache', () => {
            expect(FN('file.txt', 'local')).toEqual(true);
            expect(spyFS).toHaveBeenCalledTimes(1);
            expect(FN('file.txt', 'local')).toEqual(true);
            expect(spyFS).toHaveBeenCalledTimes(2);
        });
        it('test local files with cache', () => {
            const opts = { cache: {} };
            expect(FN('file.txt', 'local', opts)).toEqual(true);
            expect(spyFS).toHaveBeenCalledTimes(1);
            expect(FN('file.txt', 'local', opts)).toEqual(true);
            expect(spyFS).toHaveBeenCalledTimes(1); // should not be called again due to cache
        });
        it('test local files case insensitive', () => {
            const optsCI = { caseSensitive: false };

            // local text files
            expect(FN('file.txt', 'Local content')).toEqual(false);
            expect(FN('file.txt', 'Remote content')).toEqual(false);
            expect(FN('file.txt', 'Local content', optsCI)).toEqual(true);
            expect(FN('file.txt', 'Remote content', optsCI)).toEqual(false);

            // local json
            expect(FN('file.json', 'Local')).toEqual(false);
            expect(FN('file.json', 'Local', optsCI)).toEqual(true);
        });
        it('test remote files', () => {
            expect(FN('file.txt', 'local', opts)).toEqual(false);
            expect(FN('file.txt', 'remote', opts)).toEqual(true);
            expect(FN('file2.txt', 'local', opts)).toEqual(false);
            expect(FN('foo/other', 'local', opts)).toEqual(false);
            expect(FN('foo/other', 'other', opts)).toEqual(false);
            expect(FN('foo/other', 'remote', opts)).toEqual(true);
            expect(FN('bar/other', 'local', opts)).toEqual(false);
        });
        it('test remote files case insensitive', () => {
            const specialOpts = { caseSensitive: false, repo };

            // local text files
            expect(FN('file.txt', 'Local content', { repo })).toEqual(false);
            expect(FN('file.txt', 'Remote content', { repo })).toEqual(false);
            expect(FN('file.txt', 'Local content', specialOpts)).toEqual(false);
            expect(FN('file.txt', 'Remote content', specialOpts)).toEqual(true);
        });
    });
    describe('json', () => {
        const file = 'file.json';
        const opts = { base };
        it('test json files', () => {
            const optsSpecial = { base, repo, inverted: true };
            expect(FN(file, { some: 'local' })).toEqual(true);
            expect(FN(file, { some: 'remote' })).toEqual(false);
            expect(FN(file, { fs: '1.0.2' }, { base })).toEqual(true);
            expect(FN(file, { fs: '1.0.2' }, { base, repo })).toEqual(true);
            expect(FN(file, { fs: '1.0.1' }, optsSpecial)).toEqual(true);
        });
        it('test invalid json file trigger warning message', () => {
            const file = 'invalid.json';
            let spyWARN = jest.spyOn(LOG, 'WARN');
            expect(FN(file, { key: 'value' })).toEqual(false);
            const error = `Unexpected token 'i', "in valid" is not valid JSON`;
            const msg = `Failed to parse JSON file: ${file}, error: ${error}`;
            expect(spyWARN).toHaveBeenCalledWith(msg);
            spyWARN.mockRestore();
        });
        it('should check if JSON contains specific key-value pairs', () => {
            expect(FN(file, { key: 'value' })).toEqual(false);
            expect(FN(file, { some: 'local' })).toEqual(true);
            expect(FN(file, { some: 'local' }, opts)).toEqual(false);
            expect(FN(file, { fs: '1.1.2' }, opts)).toEqual(false);
            expect(FN(file, { fs: '1.0.2', log: false }, opts)).toEqual(true);
            expect(FN(file, { log: false }, opts)).toEqual(true);
            expect(FN(file, { key: 'value' }, repoOpts)).toEqual(false);
            expect(FN(file, { some: 'local' }, repoOpts)).toEqual(false);
            expect(FN(file, { some: 'remote' }, repoOpts)).toEqual(true);
        });
        it('should respect the inverted option', () => {
            const inverted = true;
            const search = { key: 'value' };
            expect(FN(file, search, { inverted })).toEqual(true);
            expect(FN(file, search, { inverted, repo })).toEqual(true);
        });
    });
});

describe('mergeOpts', () => {
    const FN = mergeOpts;
    it('should merge local and global options correctly', () => {
        const localOpts = { caseSensitive: true };
        const globalOpts = { inverted: true, repo };
        const expected = { caseSensitive: true, inverted: true, repo };
        expect(FN(localOpts, globalOpts)).toEqual(expected);
    });
});

describe('✅ runCheck()', () => {
    const FN = runCheck;
    const file = 'file.txt';
    const other = 'foo/other';
    const TEST_EXISTS = { type: 'exists', value: true };
    const TEST_LOCAL = { type: 'contains', value: 'local' };
    const TEST_LOCAL_V2 = { type: 'contains', value: 'Local' };
    const TEST_GLOBAL = { type: 'contains', value: 'remote' };
    const TEST_GLOBAL_V2 = { type: 'contains', value: 'Remote' };
    let mockCommand: jest.SpyInstance;
    beforeEach(() => {
        mockCommand = spyOnURLs(mockConfig);
        mock(LOCAL_FILES);
    });
    afterEach(() => {
        mock.restore();
        mockCommand.mockRestore();
    });
    it('should test the existence of the file', () => {
        const testID = 'foo-1';
        const checks = { [testID]: TEST_EXISTS };
        expect(FN({ [file]: checks })).toEqual({ [file]: { [testID]: true } });
    });
    it('should test if the file contains a specific string', () => {
        const testID = 'foo-1';
        const checks = { [testID]: TEST_LOCAL };
        const EXPECTED = { [file]: { [testID]: true } };
        expect(FN({ [file]: checks })).toEqual(EXPECTED);
    });
    it('should test if the file contains a specific string case insensitively', () => {
        const opts = { caseSensitive: false };
        const testID = 'foo-1';
        const checks = { [testID]: TEST_LOCAL_V2 };
        const EXPECTED = { [file]: { [testID]: true } };
        expect(FN({ [file]: checks }, opts)).toEqual(EXPECTED);
    });
    it('should do multiple tests locally', () => {
        const testID1 = 'foo-1';
        const testID2 = 'foo-2';
        const checks1 = { [testID1]: TEST_EXISTS, [testID2]: TEST_LOCAL };
        const checks2 = { [testID2]: TEST_LOCAL };
        expect(FN({ [file]: checks1, [other]: checks2 })).toEqual({
            [file]: { [testID1]: true, [testID2]: true },
            [other]: { [testID2]: false },
        });
    });
    it('should do multiple tests globally', () => {
        const opts = { repo };
        const testID1 = 'foo-1';
        const testID2 = 'foo-2';
        const checks1 = { [testID1]: TEST_EXISTS, [testID2]: TEST_GLOBAL };
        const checks2 = { [testID2]: TEST_LOCAL };
        expect(FN({ [file]: checks1, [other]: checks2 }, opts)).toEqual({
            [file]: { [testID1]: true, [testID2]: true },
            [other]: { [testID2]: false },
        });
    });
    it('should do multiple tests global with different case', () => {
        const opts = { repo };
        const opts_CI = { repo, caseSensitive: false };
        const testID1 = 'exists-1';
        const testID2 = 'contains-global-2';
        const checks_v1 = { [testID1]: TEST_EXISTS, [testID2]: TEST_GLOBAL };
        const checks_v2 = { [testID1]: TEST_EXISTS, [testID2]: TEST_GLOBAL_V2 };
        // test with default option: case sensitive
        expect(FN({ [file]: checks_v1 }, opts)).toEqual({
            [file]: { [testID1]: true, [testID2]: true },
        });
        expect(FN({ [file]: checks_v2 }, opts)).toEqual({
            [file]: { [testID1]: true, [testID2]: false },
        });
        // test without sensitive case option (case insensitive)
        expect(FN({ [file]: checks_v1 }, opts_CI)).toEqual({
            [file]: { [testID1]: true, [testID2]: true },
        });
        expect(FN({ [file]: checks_v2 }, opts_CI)).toEqual({
            [file]: { [testID1]: true, [testID2]: true },
        });
    });
});

describe('getDiffs', () => {
    let mockCommand: jest.SpyInstance;
    const optsCS = { caseSensitive: false };
    beforeEach(() => {
        mock({
            'file.txt': 'das ist\n Robert Willemelis\n aus Berlin Robert Willemelis',
            'file.json': _({ deps: { fs: '1.0.2', log: '1.2.3' } }),
        });
        mockCommand = spyOnURLs(mockConfig);
    });
    afterEach(() => {
        mock.restore();
        mockCommand.mockRestore();
    });
    const FN = getDiffs;
    const FILE = 'file.txt';
    const FILE_JSON = 'file.json';
    const ID_EXIST = 'file-exists';
    const HAS_DEPS = 'has-deps';
    const HAS_NAME = 'has-name';
    const HAS_CITY = 'has-city';
    const HAS_PLACEHOLDER = 'has-placeholder';
    const list = ['Robert Willemelis', '<foo>', '<bar>'];
    const CHECKS = {
        [FILE]: {
            [ID_EXIST]: { type: 'exists', value: true },
            [HAS_NAME]: { type: 'contains', value: 'Robert Willemelis' },
            [HAS_CITY]: { type: 'contains', value: 'Berlin', opts: optsCS },
            [HAS_PLACEHOLDER]: {
                type: 'contains',
                value: list,
                opts: optsCS,
            },
        },
        [FILE_JSON]: {
            [HAS_DEPS]: {
                type: 'contains',
                value: deps,
                opts: { base: 'deps' },
            },
        },
    };
    const cache = {};
    const config = {
        local: { cache },
        remote: { cache, repo },
    };
    it('should check dependencies', () => {
        const results = {
            remote: { [FILE_JSON]: { [HAS_DEPS]: true } },
            local: { [FILE_JSON]: { [HAS_DEPS]: false } },
        };
        const diffs = FN(CHECKS, results, config);
        const expected = {
            diffs: {
                'file.json:has-deps': {
                    remote: true,
                    local: false,
                    file: FILE_JSON,
                    id: 'has-deps',
                    expected: deps,
                    remoteValue: { fs },
                    localValue: { fs, log: '1.2.3' },
                },
            },
            ok: {},
        };
        expect(diffs).toEqual(expected);
    });
    it('should handle array support in getDiff', () => {
        const results = {
            remote: { [FILE]: { [HAS_PLACEHOLDER]: false } }, // foobar not exists as testID
            local: { [FILE]: { [HAS_PLACEHOLDER]: false } },
        };
        const diffs = FN(CHECKS, results, config);
        const expected = {
            ok: {
                'file.txt:has-placeholder': {
                    remote: false,
                    local: false,
                    file: 'file.txt',
                    id: 'has-placeholder',
                    expected: list,
                    remoteValue: ['Robert Willemelis'],
                    localValue: ['Robert Willemelis'],
                },
            },
            diffs: {},
        };
        expect(diffs).toEqual(expected);
        // expect(FN('file.txt', ['Robert Willemelis', 'MIT'], optsIn)).toEqual(true);
    });
    it('should skip comparing test with unknown IDs', () => {
        const spy = jest.spyOn(LOG, 'WARN');
        const results = {
            remote: { [FILE]: { foobar: true, [ID_EXIST]: true } }, // foobar not exists as testID
            local: { [FILE]: { foobar: true, [ID_EXIST]: true } },
        };
        const diffs = FN(CHECKS, results, config);
        const expected = {
            diffs: {},
            ok: {
                'file.txt:file-exists': {
                    remote: true,
                    local: true,
                    file: 'file.txt',
                    id: 'file-exists',
                    expected: true,
                    remoteValue: '',
                    localValue: '',
                },
            },
        };
        expect(diffs).toEqual(expected);
        expect(spy).toHaveBeenCalledWith('[file.txt] Check not found: foobar');
    });
    it('should return different diffs', () => {
        const results = {
            remote: {
                [FILE]: {
                    [ID_EXIST]: true,
                    [HAS_NAME]: false,
                    [HAS_CITY]: true,
                },
            },
            local: {
                [FILE]: {
                    [ID_EXIST]: true,
                    [HAS_NAME]: true,
                    [HAS_CITY]: true,
                },
            },
        };
        const diffs = FN(CHECKS, results, config);
        const expected = {
            diffs: {
                'file.txt:has-name': {
                    remote: false,
                    local: true,
                    file: 'file.txt',
                    id: 'has-name',
                    expected: 'Robert Willemelis',
                    remoteValue: undefined,
                    localValue: 'Robert Willemelis',
                },
            },
            ok: {
                'file.txt:has-city': {
                    remote: true,
                    local: true,
                    file: 'file.txt',
                    id: 'has-city',
                    expected: 'Berlin',
                    remoteValue: 'berlin',
                    localValue: 'Berlin',
                },
                'file.txt:file-exists': {
                    remote: true,
                    local: true,
                    file: 'file.txt',
                    id: 'file-exists',
                    expected: true,
                    remoteValue: '',
                    localValue: '',
                },
            },
        };
        expect(diffs).toEqual(expected);
    });
});
