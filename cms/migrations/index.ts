import * as migration_20261224_073219_first from './20261224_073219_first';
import * as migration_20261225_063158_orders from './20261225_063158_orders';
import * as migration_20261225_072043_files from './20261225_072043_files';

export const migrations = [
  {
    up: migration_20261224_073219_first.up,
    down: migration_20261224_073219_first.down,
    name: '20261224_073219_first',
  },
  {
    up: migration_20261225_063158_orders.up,
    down: migration_20261225_063158_orders.down,
    name: '20261225_063158_orders',
  },
  {
    up: migration_20261225_072043_files.up,
    down: migration_20261225_072043_files.down,
    name: '20261225_072043_files'
  },
];
