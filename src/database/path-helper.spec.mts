// @author Lars Jacobs
// @date 2023-11-27

import { describe, expect, it } from 'vitest';
import { getDatabaseDirectory, getProductionDb } from './path-helper.mjs';
import path from 'path';
import { Query } from './queries.mjs';

describe(getDatabaseDirectory, () => {
    it('should return the correct path', () => {
        const received = getDatabaseDirectory();
        const result = received.split('team-07')[1]
        const expected = path.join(' ', 'database-files').trim();
        expect(result).toEqual(expected)
    })
});

describe(getProductionDb, () => {
    it('should return a Query object with correct path', () => {
        const projectLocation = path.resolve('.').split('team-07')[0];
        if (projectLocation === undefined) throw new Error('Project location not found');
        const client_channels = path.join(projectLocation, 'team-07', 'database-files', 'database-clients-channels.json');
        const messages = path.join(projectLocation, 'team-07', 'database-files', 'database-messages');
        const shared_files = path.join(projectLocation, 'team-07', 'database-files', 'database-shared-files');
        expect(getProductionDb()).toEqual(new Query(client_channels, messages, shared_files));
    })
});
