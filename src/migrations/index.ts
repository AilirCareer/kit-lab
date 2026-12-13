import * as migration_20261213_070948_initial from './20261213_070948_initial';

export const migrations = [
  {
    up: migration_20261213_070948_initial.up,
    down: migration_20261213_070948_initial.down,
    name: '20261213_070948_initial'
  },
];
