export type REPO = {
    owner: string;
    repo: string;
    branch: string;
};
export type CHECK_ITEM = {
    type: string;
    value: any;
    opts?: OPTS;
};
export type CHECK_ITEMS = {
    [key: string]: CHECK_ITEM;
};

export type CHECKS = {
    [filePath: string]: CHECK_ITEMS;
};
export type CHECK_RESULT = {
    [filePath: string]: {
        [testID: string]: boolean;
    };
};

export type OPTS = {
    repo?: REPO;
    caseSensitive?: boolean;
    inverted?: boolean;
    base?: string;
    cache?: Record<string, CACHE_ITEM>;
};
export type OBJECT = Record<string, unknown>;
export type CACHE_ITEM = {
    content: string;
    exists: boolean;
};
export type CONTENT_ITEM = {
    content: string;
    exists: boolean;
};
