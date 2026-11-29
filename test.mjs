import { test } from "node:test";
import assert from "node:assert/strict";
import {
	parseNotes,
	makePayload,
	DEMO,
	LESSONS,
	notebook,
	notesText,
} from "./core.mjs";
test("demo is valid and sections remain observations and hypotheses", () => {
	assert.deepEqual(parseNotes(JSON.stringify(DEMO)), DEMO);
});
test("model JSON fences accepted and incomplete answers rejected", () => {
	assert.equal(
		parseNotes("```json\n" + JSON.stringify(DEMO) + "\n```").title,
		DEMO.title,
	);
	assert.throws(() => parseNotes('{"title":"test"}'));
	assert.throws(() => parseNotes("no json"));
});
test("image and user prompt are passed in the vision request without executable HTML", () => {
	let p = makePayload("data:image/jpeg;base64,QUJD", "How does it work?");
	assert.equal(
		p.messages[1].content[1].image_url.url,
		"data:image/jpeg;base64,QUJD",
	);
	assert.equal(
		p.messages[1].content[0].text.includes("How does it work?"),
		true,
	);
	assert.throws(() => makePayload("https://evil.example/image", "x"));
});

test("all lessons use valid notes and one valid answer", () => {
	assert.equal(LESSONS.length, 3);
	for (const item of LESSONS) {
		assert.deepEqual(parseNotes(JSON.stringify(item.notes)), item.notes);
		assert.ok(
			item.quiz.answer >= 0 && item.quiz.answer < item.quiz.options.length,
		);
		assert.ok(item.quiz.explanation.length > 20);
	}
});
test("notebook keeps bounded text notes and excludes images and credentials", () => {
	const item = { ...DEMO, image: "private-photo", apiKey: "private-token" };
	const saved = notebook([item, null, ...Array(10).fill(DEMO)]);
	assert.ok(saved.length <= 6);
	assert.ok(!JSON.stringify(saved).includes("private-"));
	assert.ok(notesText(saved[0]).includes(DEMO.explore));
	assert.deepEqual(notebook({}), []);
});
