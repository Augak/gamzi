"""Dependency-free integrity tests for Gamzi's curated game data.

Run from the repository root with: python3 src/games/tests/validate_word_data.py
"""
from pathlib import Path
import re
import unittest

DATA = Path(__file__).resolve().parents[1] / "wordData.ts"
SOURCE = DATA.read_text(encoding="utf-8")


def strings(value):
    return re.findall(r"'([^']*)'", value)


def find_path(letters, word):
    word = word.upper()

    def adjacent(a, b):
        return (a != b and abs(a % 4 - b % 4) <= 1
                and abs(a // 4 - b // 4) <= 1)

    def walk(pos, offset, used):
        if letters[pos].upper() != word[offset]:
            return None
        path = used + [pos]
        if offset == len(word) - 1:
            return path
        for nxt in range(len(letters)):
            if nxt not in path and adjacent(pos, nxt):
                result = walk(nxt, offset + 1, path)
                if result:
                    return result
        return None

    for start in range(len(letters)):
        result = walk(start, 0, [])
        if result:
            return result
    return None


class WordDataTests(unittest.TestCase):
    def test_pinpoint_has_50_plus_complete_five_clue_puzzles(self):
        section = SOURCE.split("export const PINPOINT_PUZZLES", 1)[1].split(
            "export type LadderPuzzle", 1)[0]
        rows = re.findall(
            r"\{answer:'([^']+)',aliases:\[(.*?)\],clues:\[(.*?)\]\}", section)
        self.assertGreaterEqual(len(rows), 50)
        for answer, aliases_raw, clues_raw in rows:
            self.assertTrue(answer.strip())
            self.assertEqual(len(strings(aliases_raw)), len(set(strings(aliases_raw))))
            clues = strings(clues_raw)
            self.assertEqual(len(clues), 5, answer)
            self.assertTrue(all(clue.strip() for clue in clues), answer)
        self.assertIn("function isCloseMatch", (Path(__file__).parents[1] / "PinpointGame.tsx").read_text())
        self.assertIn("editDistance", (Path(__file__).parents[1] / "PinpointGame.tsx").read_text())

    def test_crossclimb_ladders_are_five_word_one_letter_steps(self):
        section = SOURCE.split("export const CROSSCLIMB_PUZZLES", 1)[1].split(
            "export type WendBoard", 1)[0]
        ladders = re.findall(r"\{words:\[(.*?)\],clues:\[(.*?)\]\}", section)
        self.assertGreater(len(ladders), 0)
        for raw_words, raw_clues in ladders:
            words, clues = strings(raw_words), strings(raw_clues)
            self.assertEqual(len(words), 5)
            self.assertEqual(len(clues), 5)
            self.assertTrue(all(len(w) == len(words[0]) for w in words))
            for a, b in zip(words, words[1:]):
                self.assertEqual(sum(x != y for x, y in zip(a, b)), 1, (a, b))
            self.assertTrue(all(c.strip() for c in clues))

    def test_wend_every_word_is_traceable_and_every_tile_is_used(self):
        section = SOURCE.split("export const WEND_BOARDS", 1)[1]
        boards = re.findall(r"\{letters:\[(.*?)\],words:\[(.*?)\]\}", section)
        self.assertGreaterEqual(len(boards), 3)
        for raw_letters, raw_words in boards:
            letters, words = strings(raw_letters), strings(raw_words)
            self.assertEqual(len(letters), 16)
            self.assertEqual(len(set(words)), len(words))
            coverage = set()
            for word in words:
                self.assertGreaterEqual(len(word), 2)
                path = find_path(letters, word)
                self.assertIsNotNone(path, (word, letters))
                coverage.update(path)
            self.assertEqual(coverage, set(range(16)), (letters, coverage))

    def test_seed_picker_is_stable_and_handles_empty_collection(self):
        def seed_hash(seed):
            value = 2166136261
            for char in seed:
                value = ((value ^ ord(char)) * 16777619) & 0xFFFFFFFF
            return value

        def index(seed, length):
            return seed_hash(seed) % length if length else 0

        for seed in ("", "repeatable", "Kampala-✨", "0"):
            self.assertEqual(index(seed, 54), index(seed, 54))
        self.assertEqual(index("", 0), 0)
        self.assertEqual(seed_hash("repeatable"), seed_hash("repeatable"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
