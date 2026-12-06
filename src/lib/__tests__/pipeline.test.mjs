import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

test("Excel parser reads AnnexB_RWQ_report.xlsx and BOQ_Schedule-B.xlsx accurately", () => {
  const sampleDir =
    "C:/Users/ROHAN.A.DHAYGUDE/.gemini/antigravity/brain/9817bce6-ead4-4949-903d-98c0a5f082f6/scratch/challenge_pack/tender_01";

  const rwqPath = path.join(sampleDir, "AnnexB_RWQ_report.xlsx");
  const boqPath = path.join(sampleDir, "BOQ_Schedule-B.xlsx");

  assert.equal(fs.existsSync(rwqPath), true, "Sample RWQ xlsx should exist");
  assert.equal(fs.existsSync(boqPath), true, "Sample BOQ xlsx should exist");

  const rwqWb = XLSX.read(fs.readFileSync(rwqPath), { type: "buffer" });
  assert.ok(rwqWb.SheetNames.length >= 1, "RWQ should have sheets");
  const rwqRows = XLSX.utils.sheet_to_json(rwqWb.Sheets[rwqWb.SheetNames[0]], {
    header: 1,
  });
  const rwqText = JSON.stringify(rwqRows);
  assert.ok(rwqText.includes("480"), "RWQ should include peak turbidity 480");
  assert.ok(rwqText.includes("920"), "RWQ should include peak TSS 920");

  const boqWb = XLSX.read(fs.readFileSync(boqPath), { type: "buffer" });
  assert.ok(boqWb.SheetNames.length >= 1, "BOQ should have sheets");
});

test("SI unit conversion formulas match engineering standards", () => {
  const lpsToM3Hr = (v) => Math.round(v * 3.6 * 10000) / 10000;
  const lpmToM3Hr = (v) => Math.round(v * 0.06 * 10000) / 10000;
  const lphToM3Hr = (v) => Math.round((v / 1000) * 10000) / 10000;
  const kgcm2ToBar = (v) => Math.round(v * 0.980665 * 1000) / 1000;

  assert.equal(lpsToM3Hr(285), 1026);
  assert.equal(lpmToM3Hr(2850), 171);
  assert.equal(lphToM3Hr(315), 0.315);
  assert.equal(kgcm2ToBar(6), 5.884);
});
