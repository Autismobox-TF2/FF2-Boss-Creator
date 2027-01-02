# Contributing to the boss creator

Everyone can help, with or without an agent. This file says how a change gets on the site. [AGENTS.md](AGENTS.md) says which file does what. Despite its name, it is for people too.

Abilities themselves are made in the [engine](https://github.com/Autismobox-TF2/Freak-Fortress-2-Overtime). The site only shows them. A new ability or setting starts there.

## From idea to merge

1. **Open an issue**, or pick one that is open. Say in it that you want to work on it. You don't have to add labels, a maintainer does that.
2. **Wait for a yes from the owner when it is something new**, such as a card, a screen or another look. Then you don't make something that doesn't fit. You don't have to wait for a bug fix or a correction in a text.
3. **Fork this repository**, and make a branch from `main` for this one issue.
4. **Make the smallest change that solves it.** Two bugs are two issues and two pull requests.
5. **Add a file to `changes/`** if visitors can notice it, see [changes/README.md](changes/README.md).
6. **Test it yourself**: use your change in a browser, run `node tools/test_pr.mjs` after your last commit, and keep the proof. See "Proof".
7. **Open a pull request to `main`** with the proof in it, and turn on "Allow edits by maintainers".
8. **Wait for the checks and the review.** On your first pull request, the checks start only after a maintainer allows them.
9. **Solve every remark of the review**, however small. Only the owner merges. After that, the site updates by itself.

Found a way to harm visitors or their files? Don't open an issue. Report it with "Report a vulnerability" under the Security tab.

## Checking your change

There is nothing to build. Start the site with `npx http-server`, and use your change like a visitor would. Also export a boss, open it again, and see if it stayed the same.

**`node tools/test_pr.mjs` runs everything that GitHub runs on a pull request.** It is required for every pull request. It tests your last commit, and ends with the part for under "## Proof". It needs Node.js 22 or newer and Git, works on Windows, macOS and Linux, and installs the browsers itself, which takes 1 GB. It runs for about 20 minutes. "The site opens and exports" takes 13 of those and says nothing meanwhile, so it doesn't hang. A check on the pull request fails when something in it failed, or when code changed after that commit. Then run it again. That also goes for a merge with `main` that changed the same file as you.

Don't the browsers start on your computer? The command that the script names only works on Ubuntu and Debian. Otherwise, let GitHub run it: open the Actions tab of your fork, allow workflows, choose "Everything" and start it on your branch. The proof is on the page of that run.

The check only reads the text, so someone could type the result themselves, or change the checks in the same pull request. That's why GitHub runs the same tests again, and the review looks at every change in `tools/` and `.github/`.

While you work, run only what belongs to your change. On Windows, run the commands in Git Bash, which comes with [Git](https://git-scm.com).

| You changed | Run | Takes |
| --- | --- | --- |
| Anything | `node tools/changelog.mjs --check $(git merge-base main HEAD)`, after a commit | A second |
| A card, or a file in `data/` | `node tools/check_cards.mjs`, `node tools/check_tutorials.mjs`, `node tools/check_targets.mjs`, `node tools/check_sounds.mjs` and `node tools/check_demos.mjs` | Seconds |
| A file in `data/` or `js/` | `node tools/check_export.mjs`, `node tools/check_known.mjs` and `node tools/check_data.mjs` | Seconds |
| A tutorial or an example | `node tools/check_examples.mjs NAME`, with the name of the card | Seconds for one card |
| Something in `js/`, `css/` or `index.html` | `node tools/check_use.mjs` and `node tools/check_site.mjs` | Minutes |

The last three open real browsers with Playwright. Install it outside this folder, so that its files don't end up in your commit:

```
npm install --prefix ~/playwright playwright
~/playwright/node_modules/.bin/playwright install --with-deps chromium firefox
export NODE_PATH=~/playwright/node_modules
```

Add `--browser chromium` to use only one of the two browsers.

**Passing checks don't prove that something is right.** Many faults get past them, such as a button that does nothing or a file that is missing from the export. So use everything that your change touches. They also can't see if a text is true, if a picture shows the right thing, or how something looks. Before you open the pull request:

- Use it several times in a row, in another order, and together with other cards. Undo and redo it, load the page again, and export a boss and open it again.
- Try a new card once under each trigger and with each kind of target it accepts. Put a new target on three or four different abilities. The checks go through all the others.
- Play a new card for at least three rounds: use it more than once in a round, and see that nothing stays behind in the next one. Also try it at a bad moment, such as when the boss or the target dies in the middle of it.
- Look up what the engine really does before you write it in a card or a tutorial, and say in the pull request where you found it.
- Choose an icon that exists in `icons.svg`.
- Try each setting filled in, left empty and left out, with a very low and a very high number, and together with the other settings of the card.
- When you fix a bug that a check could have found, add it to a check.

### You test it yourself

Everyone who opens a pull request has tested it, on their own computer. No one else does that for you, and a pull request without proof isn't reviewed.

Everything you need is free: Node.js, the browsers, Team Fortress 2 and a TF2 server on your own computer. You only need the game for a new card, clip or tutorial:

1. Export the boss from your version of the site.
2. Follow [Testing in the game](https://github.com/Autismobox-TF2/Freak-Fortress-2-Overtime/blob/main/docs/testing-in-game.md) in the engine's repository. It goes from nothing to a server with your boss, bots and a video.
3. For the clip of a card, [tf2/cards/README.md](tf2/cards/README.md) says how it should look.

Can't do that? Then open an issue with your idea, so someone else can make it. Never copy a clip of another card to get past the check.

## Proof

Every pull request has a `## Proof` section, also one by the owner or an agent of the owner. "I tested it and it works" is not proof. Someone who reads it has to see that it works.

| Your change | Proof |
| --- | --- |
| Every change | What `node tools/test_pr.mjs` prints at the end: every test, its result and the commit |
| A fix | The same steps without and with the change: a picture, a video or the output of a check that fails without it |
| Something visitors see or do | A picture or video of the real page, without and with the change. Something new only needs the new picture |
| A card, target or tutorial that is new or works differently | A video from the game of a boss that you exported from your version of the site, and its config. Also a picture of the card in the list and its pop-up. For a better text on a card, only the picture |
| What an export holds | The config before and after, and the part that changed |
| A check or a tool | Its output when all is well, and its output with a mistake that you put in on purpose |
| Only documents | The output of each command that you wrote down or changed. If there is none, say that only text changed |

- **An issue about a fault has proof too**: a picture or video of it.
- **Say which commit it shows.** When you change the code after that, test again and replace the proof. Commits that only merge `main` in don't count.
- **Use a picture when one moment shows it**, and a short video for movement or timing. No mock-ups, and no output that you typed or changed yourself. Cropping is fine.
- **Recording is free** with [OBS](https://obsproject.com), or with the Snipping Tool of Windows 11. GitHub takes a video of at most 10 MB, as `.mp4`, `.mov` or `.webm`. [Testing in the game](https://github.com/Autismobox-TF2/Freak-Fortress-2-Overtime/blob/main/docs/testing-in-game.md) says how to keep it small and your name out of it.
- **An agent can't record the game or judge how something looks?** Then the person it works for does that.
- Use Saxton Hale or TF2's own models, not other models made by others. Leave out names and other personal details.
- Upload the files with the text on GitHub. Do not commit them.

## Text of a pull request

Write for someone who hasn't seen the issue or the code. They should understand on the first read what changes and what it means for them. Use these parts, in this order:

1. The 🤖 line if an agent wrote it, see "Working with agents", then `Fixes #number`, and the pull requests that have to be merged first.
2. **`## Why`**: what goes wrong or is missing today, in one to three sentences.
3. **`## What changed`**: numbered steps, one change each.
4. **`## What changes from now on`**: what visitors or contributors do differently after the merge, as steps if there are several. If nobody has to do anything, say so.
5. **`## Proof`**: see the table under "Proof".
6. **`## Tested`**: how you checked it.

Run `node tools/check_pr.mjs TEXT.md` on a file with your text before you open the pull request. It finds parts that are missing. A check on the pull request does the same, and runs again when you change the text.

How to write them:

- **Say what it was and what it is now.** "It now prints every description that changed", not only "prints descriptions".
- **Start with what someone notices or does.** Explain the name of a file, script or setting the first time, and leave out details of the code that nobody needs to judge the change.
- **One change per step, in short sentences.** Put steps that someone follows in the order they do them.
- **Say it when somebody has to do nothing.** That is an answer too.
- **Read it once more as someone new to it.** If you have to read a sentence twice, rewrite it.

For example, instead of this:

> - `check_cards` fails for a new card until someone looked at the values that it starts with. `--seen NAME` says that they are good, and puts them in `tools/starts.json`

write this:

> ## Why
>
> A new card starts with example values, and nobody had to check those. Once, that gave every new boss a third person view.
>
> ## What changed
>
> 1. **`tools/check_cards.mjs` now also checks start values.** It fails when a card is new, or when an existing card starts with other values than before. It names the card and the values.
> 2. **You approve them with `node tools/check_cards.mjs --seen NAME`**, with the name of the card that the check gives. They are saved in the new file `tools/starts.json`.
>
> ## What changes from now on
>
> In most pull requests, nothing. When yours adds a card, or changes what a card starts with:
>
> 1. The check fails and lists the start values.
> 2. Check if they make a good start, and change them if not.
> 3. Run the command from above, and commit `tools/starts.json`. The check then passes.

Start the title with `[Website]`, also when only documents change.

## Working with agents

Agents are welcome, under these rules. They apply to everyone.

- **You are responsible** for what your agent submits. Read all of it and understand it before you ask for a review. A pull request from a fork stays a draft until then.
- **Label it.** Anything an agent writes on GitHub starts with this line, below any comments at the top. Do not put the emoji in the title.

  > 🤖 Written by an agent. Not yet reviewed by a human.

  Once you have read all of it, you change the line to:

  > 🤖 Written by an agent, but I (human) reviewed it before posting.
- **Leave out links to a conversation with an AI, and "Generated by" lines**, in texts and in commits. Some tools add them by themselves, so look before you post.
- **People talk to people.** Don't let a bot answer someone, argue about a review or hold a discussion for you.
- **Say only what happened.** An agent writes "I didn't check this" when it didn't.
- **Name yourself as co-author.** Each commit that an agent makes ends with the line `Co-authored-by: Your Name <ID+username@users.noreply.github.com>`, so GitHub lists you as a contributor too. Your own noreply address is in your [email settings](https://github.com/settings/emails). An agent that doesn't know it asks, and doesn't make one up.

## What you may add

- Your own work, or work with a license that allows it here. This repository is under the AGPL-3.0, and so is what you add. Name where it came from in the pull request.
- No bosses, models, sounds or configs made by others. Files from Team Fortress 2 go only in `tf2/`, see [tf2/README.md](tf2/README.md).
- Nothing that sends something a visitor makes or opens to a server. Everything stays on their device.

## Reviewing

Someone other than the author reviews the code of every pull request. That can be a person or another agent. The owner then decides about the merge.

- **Read the whole change before you run it**, also changes in `tools/` and `.github/`.
- **Look at the proof first.** Is it all there, does it show this change, and is it about the newest code? If not, ask for it, and say **Changes requested**.
- **Judge the code**, not only the text of the pull request. Open and export a few bosses with and without the change, and compare them. Old bosses must stay the same.
- **Check what no script can**: if the texts are true and clear, if the clip shows what the card does, and if the pictures under "Proof" are about this change.
- **Leave one comment with the result.** It says **Approved** or **Changes requested**, and names the commit. For each fault, say where it is, what goes wrong and how to fix it.
- **Look again after new commits.** An approval counts only for the commit it names.
