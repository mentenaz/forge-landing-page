Helm is the GitHub client built into Forge Super. It lets you find a repository, read its code and history, review and merge its pull requests, see why a workflow run failed, keep up with your inbox and clone, without opening a browser. This tutorial signs you in, finds a repository, works on a pull request, reviews its changes, looks at a workflow run, reads the code without cloning, and then clones it.

It takes about twenty-five minutes. You need a GitHub account, and `git` installed if you want to clone.

## 1. Open the panel

Press `Ctrl+K` then `H`, or click the **Helm** icon in the status bar. It opens on the left.

The first time, it shows a sign-in screen.

[//]: # (TODO screenshot helm-panel-1-signin.png: The Helm panel's sign-in screen with Login with GitHub and Use a token instead.)

## 2. Sign in

Click **Login with GitHub**. Helm shows a **one-time code** and a link:

1. Click **Open** to open the link in your browser. You can copy the code from the panel with the copy icon.
2. Enter the code on GitHub and approve the sign-in.
3. Come back to Forge Super. Helm signs in by itself.

You do not need the GitHub command line. Helm signs in through its own GitHub app, and keeps your token in your system's credential store (Windows Credential Manager on Windows), never in a settings file.

Two other ways in are on the same screen:

- **Use a token instead** takes a personal access token. A classic one needs the `repo`, `read:org` and `user` permissions. A fine-grained one limits Helm to the repositories you choose.
- **Use GitHub CLI** appears only if `gh` is installed. It copies one of its accounts' tokens once. Helm keeps its own copy and does not run `gh` again for it.

If you belong to an organisation that restricts third-party apps, its repositories do not show up until an owner approves Helm. The sign-in screen links to the page in your GitHub settings where you can request that.

## 3. Find your way around

After signing in you see your name and a menu:

| Menu item | What it does |
| --- | --- |
| **View Profile** | Opens your profile, with the items below |
| **Organizations** | The organisations you belong to. It is shown only if you belong to any |
| **Inbox** | What is waiting on you: see [step 9](#9-keep-up-with-your-inbox) |
| **Repositories** | Your repositories, and the ones shared with you |
| **Search GitHub** | Search every public repository on GitHub |
| **Create Repository** | Make a new repository |
| **Logout** | Sign out |

**View Profile** shows your details and a short list of its own:

| Item | What it does |
| --- | --- |
| **Edit Profile** | Change your GitHub profile |
| **Repositories** | Your repositories, with how many there are |
| **Organizations** | Your organisations. Shown only if you belong to any |
| **Invitations** | Invitations to repositories and organisations. Shown only while you have some waiting |
| **Account Security** | Opens GitHub's own security settings page in your browser. Helm does not show your security details itself |

A back arrow at the top takes you to the screen you were on before.

## 4. Find a repository

Click **Repositories**. **My repositories** lists your own, and **Shared with me** lists those you were added to as a collaborator, with their owners. Type in the box that says **Search repositories…** to filter your list. Lists show ten rows at a time, with **Back** and **Next** and a "Page 2 of 7" line when there is more than one page.

To look beyond your own repositories, use **Search GitHub** and type in **Search GitHub repositories…**. Click a result to open it.

You can move through a list with `Up` and `Down`, and open the selected row with `Enter`.

## 5. Look around a repository

Click a repository to open it. Its page lists what it holds:

| Section | What it shows |
| --- | --- |
| **Branches** | The branches |
| **Collaborators** | Who has access, and you can add or remove people |
| **Issues** | Issues and their comments, and a box to post a comment |
| **Pull requests** | Pull requests: read, create, edit, close, reopen, merge and comment on them |
| **Releases** | Releases, and a way to create one |
| **Packages** | Published packages and their versions |
| **Commits** | Recent commits |
| **Actions** | Workflow runs |
| **Deployments** | Deployments |
| **Tags** | Tags |
| **Traffic** | Views, clones, referrers and popular paths |
| **Security** | Dependabot and secret-scanning alerts |

Runs under **Actions** open in their own tab: see [step 8](#8-watch-workflow-runs). Lists such as branches, commits and tags are read-only: they show information and do nothing when you click a row.

[//]: # (TODO screenshot helm-panel-2-repository.png: A repository page with its sections.)

## 6. Work on a pull request

Click **Pull requests** on a repository's page. The list has **All**, **Open** and **Closed** tabs, and **New pull request** creates one. Click a pull request to open it. You see:

- a badge (Open, Closed or Merged, and Draft if it is one), its number, who opened it, and `branch → base`;
- under the buttons, a line that says whether it can be merged;
- its labels, assignees and requested reviewers;
- the checks that ran on its latest commit, the reviews and the commits;
- the description and the comments, with a box to write a comment.

[//]: # (TODO screenshot helm-panel-4-pull-request.png: A pull request open in Helm with the merge line, the checks and the comment box.)

**The merge line.** GitHub decides whether a pull request can be merged, and Helm shows its answer: **Ready to merge**, **Can be merged** with a caution (some checks that are not required are failing), or the reason it cannot be: it has merge conflicts, its branch is behind the base, a required review or check is missing, or it is a draft. While GitHub is still working it out the line says so, and Helm asks again a few times by itself.

**Checks.** Each check is listed with its result: Passed, Failed, Running, Queued, Skipped, Cancelled or Neutral. Click one to open its page in your browser. Older-style commit statuses are not shown.

**Comment.** Type in the box under the thread and click **Comment**. The box empties once GitHub has accepted the comment, so one that failed to send is still there to try again. Issues have the same box.

**Edit, Close and Reopen.** **Edit** changes the title and the description. **Close** closes the pull request, and a closed one offers **Reopen**. A merged pull request has none of these, because GitHub does not let it be reopened.

**Merge.** **Merge…** is greyed out unless GitHub says the pull request can be merged. Click it and a dialog names the pull request and the branch it goes into, and asks for:

- the method: a merge commit, a squash or a rebase. If the repository says which it allows, only those are offered;
- the commit title, which a rebase does not have;
- whether to delete the branch afterwards. This is offered only for a branch in the repository itself, never for the default branch or a fork's. If the branch cannot be deleted, the merge still stands.

A merge cannot be undone from here. Helm sends the commit you were looking at, so if someone pushes to the branch in the meantime GitHub refuses the merge and you can look again.

[//]: # (TODO screenshot helm-panel-5-merge.png: The merge dialog with the method, the commit title and the delete-branch switch.)

**Staying current.** While a pull request or an issue is open, Helm checks it for news every 30 seconds, or every 15 while its checks are still running, so a reply or a finished check appears by itself. If that check fails it says nothing and keeps what is on screen. **Refresh** does the same at once. Neither touches what you are typing.

**Draft and ready.** A draft offers **Ready for review**, and an open pull request offers **Convert to draft**.

**Keeping the branch up.** When the branch is behind its base, **Update branch** brings it up to date on GitHub.

**Checks that failed.** **Re-run failed** runs the failed Actions checks again.

**Working on it here.** With a clone of the repository open, **Check out** switches it to the pull request's branch. A fork's pull request becomes a local branch named `pr-` and its number. Helm never resets or forces anything, and it asks first if you have uncommitted changes or the branch comes from a fork.

**Reviewers, labels and assignees.** **Request review** asks someone for a review, and **Withdraw** takes the request back. **Edit** next to labels and assignees changes them, on issues too.

**Writing comments.** A comment box has **Write** and **Preview**. Type `:` for emojis and `/` for Markdown blocks. **Quote reply** starts a reply with the comment you are answering, you can react to comments, and you can edit or delete your own. Screenshots and videos can only be added on github.com.

## 7. Review the changes

Click **Review changes** on a pull request. A tab opens with a list of the changed files and one scrolling diff, coloured by your editor theme.

| Control | What it does |
| --- | --- |
| **Find a file…** | Filters the file list |
| **Unified** and **Split** | One column, or old and new side by side |
| **Wrap** | Wraps long lines |
| **Previous change** and **Next change** | Jumps through the diff |
| **Viewed** | Folds a file away once you have read it. The mark is GitHub's own, so github.com shows it too, and a file changed since says so |

**Comment on a line.** Choose a line, or several, in the diff and write your comment. **Add single comment** posts it at once. **Start a review** holds it, and **Add to review** collects more, so that they are sent together. Pending comments are kept if you close the tab.

**Finish the review.** Click **Finish review**, write a summary, choose **Comment**, **Approve** or **Request changes**, and click **Submit review**. GitHub does not let you approve or request changes on your own pull request.

**Threads.** Comments appear under their lines. **Reply** answers one, and **Resolve** folds a finished thread to one line that says who resolved it. **Unresolve** opens it again.

The tab keeps the account it was opened with. If you switch accounts, it says which one it is using and offers to switch.

A diff that GitHub refuses as too large shows GitHub's message and a link to the browser.

[//]: # (TODO screenshot helm-panel-6-review.png: The review tab with the file list, the diff and a comment thread.)

## 8. Watch workflow runs

Click **Actions** on a repository's page. Each run is listed under its commit title, and the list updates by itself while a run is going. **Search workflow runs…** searches all runs, up to the newest thousand. The first search takes a moment, because it fetches them.

**Open a run.** It opens in its own tab, with its jobs drawn as a graph that shows what each job waits for, and a minimap for moving around a large one.

- **Click a job** to see its steps, errors and log in a pane on the right. A failed job opens at its failed step, scrolled to the first error.
- **Click Run details** to see who started the run, its branch, commit and duration, and to download its artifacts.
- **Re-run all jobs**, **Re-run failed jobs**, **Re-run job** and **Cancel run** are in the pane. Cancelling asks first.

**Start a run by hand.** Click **Run workflow** on the run list, choose a branch or tag and a workflow, fill in what it asks for, and start it. Only workflows that allow a manual start (`workflow_dispatch`) are offered.

[//]: # (TODO screenshot helm-panel-7-run.png: A workflow run tab with the job graph and a failed job's log.)

## 9. Keep up with your inbox

The **Inbox** card on Helm's home page shows what is waiting on you across every repository:

| Tab | What it holds |
| --- | --- |
| **To review** | Pull requests asking for your review |
| **Assigned** | Issues and pull requests assigned to you |
| **Yours** | Your own open pull requests |
| **Notifications** | Your latest GitHub notifications, and why you got each one |

Each card says where the item stands, such as **Checks failing**, **Changes requested**, **Conflicts** or **Needs your review**. Click a card to open it. In **Notifications**, **Mark read** clears one and **Mark all read** clears them all.

GitHub does not let a fine-grained token read notifications, so that tab needs one of the other ways of signing in.

[//]: # (TODO screenshot helm-panel-8-inbox.png: The inbox with its four tabs and a few cards.)

## 10. Read the code without cloning

Click **Open Workspace** on the repository's page. A tab opens that shows the whole repository, read-only:

| Page | What it shows |
| --- | --- |
| **Overview** | The description, default branch, visibility, language, stars, forks, open issue and pull request counts, and the last commit |
| **Code** | A file tree, a filter for file names, the README, and the selected file with syntax colours. Images are shown too |
| **Commits** | The history of the branch, or of a single file or folder, and each commit's changed files and patch |
| **Compare** | The commits and changed files between two branches or tags |
| **Search** | Code search inside this repository |
| **Pull requests** and **Issues** | The open ones, with their comment threads |
| **Actions** | The latest workflow run for the branch you are on |

The branch and tag dropdown at the top changes what you are looking at. The tab is pinned to a commit: when the branch moves on GitHub, the tab offers **Update** and never changes under you. Nothing in this tab changes anything on GitHub.

The header also shows whether you have a local copy of the repository open and how it compares to the commit in view.

[//]: # (TODO screenshot helm-panel-3-workspace.png: The workspace tab on the Code page with a file open.)

## 11. Clone it

Click **Clone repository** on the repository's page. A dialog opens that says where the clone will go: **Clones into** followed by a folder named after the repository. By default that is inside the folder you have open. To put it somewhere else, click **Choose folder…** and pick a different parent folder. Then click **Clone repository** in the dialog.

Helm runs `git clone` as the account you are signed in with, and shows **Cloning…** with the output as it arrives. **Cancel** stops it and removes the half-cloned folder. The token is used for that one command and is not stored in the clone.

When it finishes, the dialog says you have successfully cloned the repository and asks **Would you like to open that workspace?** Click **Yes** to open the clone as a new workspace. If the clone fails, the reason is shown with a **Retry** button.

If the project has a `package.json` and no `node_modules`, Helm offers to run `npm install`.

## 12. Use more than one account

You can be signed in to several GitHub accounts. The account button next to **Helm** in the panel header (its tooltip is **Switch GitHub account**) lets you:

- switch accounts without signing out;
- add another account, and choose which one is the default;
- sign out of one, which deletes its token from this machine, or remove it from the list.

Each workspace remembers which account it uses. A workspace that has never chosen uses the default.

Commits made from the Git panel are written with a name and email you choose for each account, from the account menu's **Commit email…**. Helm sets them in that repository only, and asks first if the repository already names someone else. Your global Git settings are never changed.

Push, pull and fetch from the Git panel log in as the workspace's account, so two windows can push as two different accounts. If the workspace's account cannot push to the repository but another signed-in account can, a notification offers **Switch to …**.

## 13. Create a repository

Click **Create Repository** in the menu and fill in the form:

- **Name** and **Description**;
- **Owner**, which is you or one of your organisations;
- **Private**, to keep it from the public;
- **Add .gitignore**, **Add README.md** and an **Initial commit message**.

To change an existing repository, click the settings icon (**Edit repository**) on its page. You can change its name, description, homepage, topics, and the **Issues**, **Projects**, **Wiki** and **Discussions** switches. The **Private** switch changes who can see the code. A warning appears under it as soon as you flip it, saying what saving will do, and visibility is only sent to GitHub when you actually changed it. Making a repository public exposes its code and history to everyone, and GitHub may refuse depending on your plan or organisation.

## 14. Publish a folder to GitHub

A folder that is not on GitHub yet has no remote, and the Git panel shows a **Publish** button for it. Click it, and the **Publish to GitHub** dialog opens.

1. Choose the **Owner**: you, or one of your organisations.
2. Either pick an existing repository under **Repository**, eight to a page, and click **Connect**, or click **Create new repo**, give it a **Name**, choose whether it is **Private**, and create it.
3. Helm connects the folder to that repository and pushes it, and tells you when it is done.

Publishing never forces a push, so a repository that already has history is not overwritten.

Helm runs Git in your project only once you trust it. In Restricted Mode a banner at the top of Helm says so. Trust the project when you are ready, and Helm continues. This is on purpose: a repository's own settings can name a program for Git to run.

## If something goes wrong

**An organisation's repositories are missing.** The organisation restricts third-party apps. An owner has to approve Helm. The sign-in screen links to where you can request it. Owners can read what to approve in [Helm for administrators](/docs/helm-admin).

**An "Authorize … scope" prompt appears.** GitHub refused a change because the sign-in lacks a permission, such as `repo` or `user`. Click the button, sign in again, and Helm returns you to where you were and tries the change once more.

**Merge… is greyed out.** Read the line under the buttons: it says why GitHub will not merge the pull request yet. Fix that on the branch or on GitHub, then click **Refresh**.

**Your comment did not send.** The text stays in the box. Fix the cause, such as a lost connection, and click **Comment** again.

**You get "Failed to …".** Your account has no rights on that resource, or the organisation blocks the change. Signing in again cannot fix that.

**You are asked to sign in again.** The sign-in was removed or has ended. Sign in, and the change you were making is sent again.

**It cannot connect from behind a company proxy.** Helm uses Forge Super's `proxy` setting, or the `HTTPS_PROXY` and `HTTP_PROXY` variables. The Windows system proxy is not read. Set `"proxy"` in your settings, and for Git itself run `git config --global http.proxy` with your proxy address.

**You want to remove Helm's access completely.** **Sign out** deletes Helm's copy of the token on this machine, but the token stays valid on GitHub. The account menu's **Sign out … and revoke…** also opens the GitHub page where you can revoke it everywhere.
