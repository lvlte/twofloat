#!/usr/bin/env node

/* eslint-disable import-x/no-extraneous-dependencies -- transitive deps */
/* eslint-disable n/no-extraneous-import -- transitive deps */
// @ts-expect-error - tsconfig without node types (avoid another tsconfig)
import fs from 'node:fs';
import libCoverage, { type CoverageMapData } from 'istanbul-lib-coverage';
import libReport from 'istanbul-lib-report';
import reports from 'istanbul-reports';

const map = libCoverage.createCoverageMap({});

const covFiles = [
  'coverage/unit/coverage-final.json',
  'coverage/jl/coverage-final.json',
];

for (const file of covFiles) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as CoverageMapData;
  map.merge(data);
}

const context = libReport.createContext({
  dir: 'coverage',
  coverageMap: map,
});

reports.create('text-summary').execute(context);
reports.create('lcov').execute(context);

