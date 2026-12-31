"""Structural checks for the iOS source; does not replace Xcode or device tests."""

import plistlib
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2] / "native" / "ios"


class IosStepsContractTests(unittest.TestCase):
    def test_read_only_permission(self):
        bundle = ROOT / "NexusSteps"
        info = plistlib.loads((bundle / "Info.plist").read_bytes())
        entitlement = plistlib.loads((bundle / "NexusSteps.entitlements").read_bytes())
        self.assertEqual(entitlement, {"com.apple.developer.healthkit": True})
        self.assertIn("NSHealthShareUsageDescription", info)
        self.assertNotIn("NSHealthUpdateUsageDescription", info)
        reader = (bundle / "HealthKitReader.swift").read_text()
        self.assertIn("toShare: [], read: [stepType]", reader)
        self.assertIn(".cumulativeSum", reader)
        self.assertIn("throw ReaderError.noData", reader)
        self.assertNotIn("HKQuantitySample(", reader)

    def test_project_references_and_pairing(self):
        project = (ROOT / "NexusSteps.xcodeproj" / "project.pbxproj").read_text()
        definitions = set(re.findall(r"^    ([A-F0-9]{24}) =", project, re.M))
        references = set(re.findall(r"\b[A-F0-9]{24}\b", project))
        self.assertEqual(definitions, references)
        for filename in re.findall(r"path = ([\w.]+\.swift);", project):
            self.assertTrue(list(ROOT.rglob(filename)), filename)
        core = (ROOT / "Core" / "StepsCore.swift").read_text()
        self.assertIn("nx-steps-v1=", core)
        self.assertIn("satoshisuzuki3104.github.io", core)
        self.assertIn("url.query == nil", core)
        self.assertIn("components.fragment =", core)
        vault = (ROOT / "NexusSteps" / "PairingVault.swift").read_text()
        self.assertIn("kSecAttrAccessibleWhenUnlockedThisDeviceOnly", vault)


if __name__ == "__main__":
    unittest.main()
