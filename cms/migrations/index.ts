import * as migration_20261224_073219_first from './20261224_073219_first';

export const migrations = [
  {
    up: migration_20261224_073219_first.up,
    down: migration_20261224_073219_first.down,
    name: '20261224_073219_first'
  },
];
