// Un pouvoir en images : node test/pow.mjs 1..4   (Magma, Granit, Volt, Nova)
process.argv = [process.argv[0], process.argv[1], 'captures', 'p' + (+process.argv[2] || 1)]; await import('./images.mjs');
