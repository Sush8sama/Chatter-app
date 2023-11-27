// @author Wouter Lambrecht
// @date 2023-11-27

import path from 'path';
import { Query } from './queries.mjs';

function getProjectDirectory(): string {
    const teamName = 'team-07';
    const projectName = teamName;
    const projectLocation = path.resolve('.').split(projectName)[0];
    if (projectLocation === undefined) throw new Error('Project location not found'); 
    return path.resolve(projectLocation, projectName);
}
  
/**
 * Returns the path to the production database directory.
 */
export function getDatabaseDirectory(): string {
    const projectLocation = getProjectDirectory();
    return path.join(projectLocation, 'database-files');
}

/**
 * Returns the production database.
 */
export function getProductionDb(): Query {
    const dbPath = getDatabaseDirectory();
    return new Query(
        path.join(dbPath, 'database-clients-channels.json'),
        path.join(dbPath, 'database-messages'),
        path.join(dbPath, 'database-shared-files'),
    );
}
  