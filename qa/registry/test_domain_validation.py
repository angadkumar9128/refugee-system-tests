"""Non-persistent Registry domain validation tests. Run in the staff-api container."""
import unittest
from datetime import date, timedelta
from openg2p_registry_refugee_extension.register_domain.models.enums import RefugeeGenderEnum
from openg2p_registry_refugee_extension.register_domain.schemas.refugee import G2PIntakeFormSchemaRefugee
from openg2p_registry_refugee_extension.register_domain.services.domain_validation_utils import validate_enum_values
from openg2p_registry_refugee_extension.register_domain.services.g2p_register_domain_service_refugee import (
    G2PRegisterDomainServiceRefugee, set_age_from_birth_date,
    validate_and_normalize_child_count, validate_and_normalize_household,
)

class RegistryDomainValidationTests(unittest.TestCase):
    def setUp(self):
        self.service = object.__new__(G2PRegisterDomainServiceRefugee)

    def test_invalid_gender_code_is_rejected(self):
        with self.assertRaises(Exception):
            validate_enum_values({"gender": "NOT_A_GENDER"}, {"gender": RefugeeGenderEnum})

    def test_valid_gender_code_is_accepted(self):
        validate_enum_values({"gender": "FEMALE"}, {"gender": RefugeeGenderEnum})

    def test_household_size_zero_is_rejected(self):
        with self.assertRaises(Exception):
            validate_and_normalize_household({"has_household": True, "household_size": 0})

    def test_negative_household_counts_are_rejected(self):
        for field in ("number_of_males", "number_of_females", "number_of_children_under_18"):
            with self.subTest(field=field), self.assertRaises(Exception):
                validate_and_normalize_household({"has_household": True, "household_size": 4, field: -1})

    def test_gender_counts_cannot_exceed_household_size(self):
        with self.assertRaises(Exception):
            validate_and_normalize_household({"has_household": True, "household_size": 3, "number_of_males": 2, "number_of_females": 2})

    def test_children_cannot_exceed_household_size(self):
        with self.assertRaises(Exception):
            validate_and_normalize_household({"has_household": True, "household_size": 2, "number_of_children_under_18": 3})

    def test_relationship_code_is_validated(self):
        with self.assertRaises(Exception):
            validate_and_normalize_household({"has_household": True, "is_head_of_household": False, "relationship_to_head": "INVALID"})

    def test_household_head_clears_relationship(self):
        payload = {"has_household": True, "household_size": 3, "is_head_of_household": True, "relationship_to_head": "CHILD"}
        validate_and_normalize_household(payload)
        self.assertIsNone(payload["relationship_to_head"])

    def test_no_household_clears_household_fields(self):
        payload = {"has_household": False, "household_size": 4, "household_address": "Synthetic test"}
        validate_and_normalize_household(payload)
        self.assertIsNone(payload["household_size"])
        self.assertIsNone(payload["household_address"])

    def test_child_count_decimal_is_rejected(self):
        with self.assertRaises(Exception):
            validate_and_normalize_child_count({"unaccompanied_separated_status": "UNACCOMPANIED", "child_count": 1.5})

    def test_negative_child_count_is_rejected(self):
        with self.assertRaises(Exception):
            validate_and_normalize_child_count({"unaccompanied_separated_status": "SEPARATED", "child_count": -1})

    def test_child_count_cleared_for_other_status(self):
        payload = {"unaccompanied_separated_status": "NOT_APPLICABLE", "child_count": 2}
        validate_and_normalize_child_count(payload)
        self.assertIsNone(payload["child_count"])

    def test_malformed_birth_date_rejected_by_schema(self):
        with self.assertRaises(Exception):
            G2PIntakeFormSchemaRefugee.model_validate({"birth_date": "31/31/2025"})

    def test_future_birth_date_rejected(self):
        future = (date.today() + timedelta(days=1)).isoformat()
        with self.assertRaises(Exception):
            self.service._validate_dates({"birth_date": future})

    def test_future_arrival_date_rejected(self):
        future = (date.today() + timedelta(days=1)).isoformat()
        with self.assertRaises(Exception):
            self.service._validate_dates({"arrival_date": future})

    def test_age_derived_not_trusted_from_client(self):
        payload = {"birth_date": "2000-01-01", "age": 999}
        set_age_from_birth_date(payload)
        self.assertNotEqual(payload["age"], 999)
        self.assertGreaterEqual(payload["age"], 25)

    def test_valid_household_counts_accepted(self):
        payload = {"has_household": True, "household_size": 4, "number_of_males": 2, "number_of_females": 2, "number_of_children_under_18": 1, "is_head_of_household": False, "relationship_to_head": "CHILD"}
        validate_and_normalize_household(payload)
        self.assertEqual(payload["relationship_to_head"], "CHILD")

    def test_language_field_must_be_a_list(self):
        with self.assertRaises(Exception):
            self.service._validate_list_fields({"languages_known": "en"})

    def test_language_list_rejects_blank_items(self):
        with self.assertRaises(Exception):
            self.service._validate_list_fields({"languages_known": ["en", " "]})

    def test_valid_language_list_accepted(self):
        self.service._validate_list_fields({"languages_known": ["en", "sw"]})

if __name__ == "__main__":
    unittest.main(verbosity=2)
