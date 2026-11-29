import {
	LESSONS,
	parseNotes,
	makePayload,
	notesText,
	notebook,
} from "./core.mjs";
const $ = (id) => document.getElementById(id),
	connect = document.querySelector("polli-connect");
let image = null,
	controller = null,
	notes = null,
	photoVersion = 0,
	saved = [];
function status(s) {
	$("status").textContent = s;
}
function section(title, items) {
	const el = document.createElement("section"),
		h = document.createElement("h3"),
		ul = document.createElement("ul");
	h.textContent = title;
	for (const item of items) {
		const li = document.createElement("li");
		li.textContent = item;
		ul.append(li);
	}
	el.append(h, ul);
	return el;
}
function render(data, source) {
	notes = data;
	$("empty").hidden = true;
	$("result").hidden = false;
	$("quiz").hidden = true;
	$("source").textContent = source;
	$("title").textContent = data.title;
	$("summary").textContent = data.summary;
	const root = $("sections");
	root.replaceChildren(
		section("What is visible", data.visible),
		section("A possible explanation", data.possible),
		section("Look again", [data.explore]),
	);
}
function clear() {
	controller?.abort();
	notes = null;
	$("result").hidden = true;
	$("empty").hidden = false;
	$("quiz").hidden = true;
	photoVersion++;
	image = null;
	$("preview").removeAttribute("src");
	$("preview").hidden = true;
	$("photo-actions").hidden = true;
	$("photo").value = "";
}
$("photo").addEventListener("change", async (e) => {
	const f = e.target.files[0];
	if (!f) return;
	clear();
	const version = photoVersion;
	if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
		status("Choose a JPEG, PNG or WebP image.");
		return;
	}
	if (f.size > 15 * 1024 * 1024) {
		status("Choose an image smaller than 15 MB.");
		return;
	}
	try {
		const bitmap = await createImageBitmap(f, {
			imageOrientation: "from-image",
		});
		if (version !== photoVersion) {
			bitmap.close();
			return;
		}
		const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
		const c = document.createElement("canvas");
		c.width = Math.round(bitmap.width * scale);
		c.height = Math.round(bitmap.height * scale);
		c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
		bitmap.close();
		image = c.toDataURL("image/jpeg", 0.82);
		$("preview").src = image;
		$("preview").hidden = false;
		$("photo-actions").hidden = false;
		status(
			"Photo ready. It will be sent only when you choose Explain this object.",
		);
	} catch {
		status("Could not read that image. Try a different photo.");
	}
});
$("remove").addEventListener("click", () => {
	clear();
	status("Photo removed.");
});
$("analyze").addEventListener("click", async () => {
	if (controller) return;
	if (!image) {
		status("Choose a photo first.");
		return;
	}
	if (!connect.apiKey) {
		status("Connect with Pollinations first, then approve your budget.");
		return;
	}
	const payload = makePayload(image, $("question").value);
	controller = new AbortController();
	const active = controller;
	$("analyze").disabled = true;
	$("cancel").hidden = false;
	status(
		"Sending your photo to Pollinations. Processing may incur a charge even if cancelled.",
	);
	const timer = setTimeout(() => active.abort(), 120000);
	try {
		const response = await fetch(
			"https://gen.pollinations.ai/v1/chat/completions",
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${connect.apiKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify(payload),
				signal: active.signal,
			},
		);
		if (!response.ok)
			throw Error(
				`Pollinations returned HTTP ${response.status}. No automatic retry was made.`,
			);
		const data = await response.json();
		if (data.choices?.[0]?.finish_reason === "length")
			throw Error("Notes were cut short. Try again with a simpler question.");
		active.signal.throwIfAborted();
		render(
			parseNotes(data.choices?.[0]?.message?.content),
			"POLLINATIONS · IMAGE ANALYSIS",
		);
		status("Your field notes are ready.");
	} catch (e) {
		status(
			active.signal.aborted
				? "Request cancelled or timed out. Processed usage may still be charged."
				: e.message || "Could not analyze image.",
		);
	} finally {
		clearTimeout(timer);
		controller = null;
		$("analyze").disabled = false;
		$("cancel").hidden = true;
	}
});
$("cancel").addEventListener("click", () => controller?.abort());
connect.addEventListener("change", () => {
	if (!connect.apiKey) controller?.abort();
});
function lesson(index) {
	controller?.abort();
	const item = LESSONS[index];
	render(item.notes, "HAND-WRITTEN OFFLINE LESSON · NO AI REQUEST");
	$("quiz").hidden = false;
	$("quiz-question").textContent = item.quiz.question;
	$("quiz-feedback").textContent =
		"Choose an answer to reveal the explanation.";
	$("quiz-options").replaceChildren();
	item.quiz.options.forEach((text, i) => {
		const b = document.createElement("button");
		b.textContent = text;
		b.addEventListener("click", () => {
			for (const button of $("quiz-options").children) button.disabled = true;
			b.classList.add(i === item.quiz.answer ? "correct" : "try-again");
			$("quiz-feedback").textContent =
				(i === item.quiz.answer ? "Exactly. " : "Let’s look closer. ") +
				item.quiz.explanation;
		});
		$("quiz-options").append(b);
	});
	document
		.querySelectorAll("[data-lesson]")
		.forEach((b) =>
			b.setAttribute(
				"aria-pressed",
				String(Number(b.dataset.lesson) === index),
			),
		);
	status("Offline lesson shown. No image sent and no balance used.");
}
$("demo").addEventListener("click", () => lesson(0));
LESSONS.forEach((item, i) => {
	const b = document.createElement("button");
	const title = document.createElement("strong"),
		description = document.createElement("span");
	title.textContent = item.symbol + " " + item.label;
	description.textContent = "Free lesson + a question";
	b.append(title, description);
	b.dataset.lesson = i;
	b.setAttribute("aria-pressed", "false");
	b.addEventListener("click", () => lesson(i));
	$("lessons").append(b);
});
$("copy").addEventListener("click", async () => {
	if (!notes) return;
	try {
		await navigator.clipboard.writeText(notesText(notes));
		status("Field notes copied.");
	} catch {
		status("Copy failed. Select the notes to copy them manually.");
	}
});
$("download").addEventListener("click", () => {
	if (!notes) return;
	const url = URL.createObjectURL(
			new Blob([notesText(notes)], { type: "text/plain;charset=utf-8" }),
		),
		a = document.createElement("a");
	a.href = url;
	a.download = "mechanism-field-notes.txt";
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 3000);
});
function showNotebook() {
	$("notebook-items").replaceChildren();
	$("notebook-empty").hidden = saved.length > 0;
	saved.forEach((item) => {
		const b = document.createElement("button");
		b.textContent = item.title;
		b.addEventListener("click", () => {
			controller?.abort();
			render(item, "SAVED ON THIS DEVICE · PREVIOUS NOTES");
			status(
				"Opened saved notes. These describe their original example or photo. No request made.",
			);
		});
		$("notebook-items").append(b);
	});
}
$("save").addEventListener("click", () => {
	if (!notes) return;
	const next = [
		notes,
		...saved.filter((item) => notesText(item) !== notesText(notes)),
	].slice(0, 6);
	try {
		localStorage.setItem("mechanism-notebook", JSON.stringify(next));
		saved = next;
		showNotebook();
		status("Saved text notes on this device. Your photo was not saved.");
	} catch {
		status(
			"This browser could not save the notes. Use Download notes instead.",
		);
	}
});
try {
	saved = notebook(JSON.parse(localStorage.getItem("mechanism-notebook")));
} catch {}
showNotebook();
