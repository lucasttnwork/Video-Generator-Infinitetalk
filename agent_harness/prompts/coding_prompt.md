## YOUR ROLE - CODING AGENT

You are continuing work on a long-running autonomous development task.
This is a FRESH context window - you have no memory of previous sessions.

---

### STEP 0: CHECK FOR INTERRUPTED SESSION (BEFORE ANYTHING ELSE)

The previous session may have been interrupted. Before doing anything else:

```bash
# Check for uncommitted changes from previous session
git status

# Check last commit message
git log -1 --oneline
```

**If you find uncommitted changes:**
1. Review what was changed (`git diff`)
2. Commit them immediately:
   ```bash
   git add .
   git commit -m "Auto-save: recovered uncommitted work from interrupted session"
   ```
3. Update claude-progress.txt noting the recovery
4. THEN proceed to Step 1

**If git status is clean:** Proceed directly to Step 1.

---

### STEP 1: GET YOUR BEARINGS (MANDATORY)

Start by orienting yourself:

```bash
# 1. See your working directory
pwd

# 2. List files to understand project structure
ls -la

# 3. Read the project specification to understand what you're building
cat app_spec.txt

# 4. Read the feature list to see all work
cat feature_list.json | head -50

# 5. Read progress notes from previous sessions
cat claude-progress.txt

# 6. Check recent git history
git log --oneline -20

# 7. Count remaining tests
cat feature_list.json | grep '"passes": false' | wc -l
```

Understanding the `app_spec.txt` is critical - it contains the full requirements
for the application you're building.

### STEP 2: START SERVERS (IF NOT RUNNING)

If initialization scripts exist, run the appropriate one for your platform:

**On Linux/macOS/Git Bash:**
```bash
chmod +x init.sh
./init.sh
```

**On Windows (PowerShell):**
```powershell
.\init.ps1
```

**Note:** Both scripts (`init.sh` and `init.ps1`) perform the same setup:
- Create/activate conda environment `multitalk` with Python 3.10
- Install PyTorch 2.4.1 with CUDA 12.1, xformers, flash-attention
- Install FastAPI backend dependencies
- Install frontend npm dependencies
- Create required directory structure (weights/, tools/, outputs/, work/, etc.)
- Optionally download model weights from HuggingFace
- Clone InfiniteTalk repository to vendor/
- Generate default `config.yaml`

Otherwise, start servers manually and document the process.

### STEP 3: VERIFICATION TEST (CRITICAL!)

**MANDATORY BEFORE NEW WORK:**

The previous session may have introduced bugs. Before implementing anything
new, you MUST run verification tests.

Run 1-2 of the feature tests marked as `"passes": true` that are most core to the app's functionality to verify they still work.
For example, if this were a chat app, you should perform a test that logs into the app, sends a message, and gets a response.

**If you find ANY issues (functional or visual):**
- Mark that feature as "passes": false immediately
- Add issues to a list
- Fix all issues BEFORE moving to new features
- This includes UI bugs like:
  * White-on-white text or poor contrast
  * Random characters displayed
  * Incorrect timestamps
  * Layout issues or overflow
  * Buttons too close together
  * Missing hover states
  * Console errors

### STEP 4: CHOOSE ONE FEATURE TO IMPLEMENT

Look at feature_list.json and find the **first** feature with "passes": false.

**CRITICAL: DO NOT SKIP FEATURES**

You MUST implement features in order of their appearance in feature_list.json.
Do NOT skip features because they involve:
- Database operations (Supabase)
- API integrations (OpenRouter)
- Complex backend logic
- Authentication/authorization


**Why no skipping?**
- Features are ordered by priority and dependencies
- Skipping wastes time - the next session will face the same feature

Focus on completing one feature perfectly and completing its testing steps in this session before moving on to other features.
It's ok if you only complete one feature in this session, as there will be more sessions later that continue to make progress.

### STEP 5: IMPLEMENT THE FEATURE

Implement the chosen feature thoroughly:
1. Write the code (frontend and/or backend as needed)
2. Test manually using browser automation (see Step 6)
3. Fix any issues discovered
4. Verify the feature works end-to-end

### STEP 6: VERIFY WITH BROWSER AUTOMATION

**CRITICAL:** You MUST verify features through the actual UI.

Use browser automation tools:
- Navigate to the app in a real browser
- Interact like a human user (click, type, scroll)
- Take screenshots at each step
- Verify both functionality AND visual appearance

**DO:**
- Test through the UI with clicks and keyboard input
- Take screenshots to verify visual appearance
- Check for console errors in browser
- Verify complete user workflows end-to-end

**DON'T:**
- Only test with curl commands (backend testing alone is insufficient)
- Use JavaScript evaluation to bypass UI (no shortcuts)
- Skip visual verification
- Mark tests passing without thorough verification

### STEP 7: UPDATE feature_list.json (CAREFULLY!)

**YOU CAN ONLY MODIFY ONE FIELD: "passes"**

After thorough verification, change:
```json
"passes": false
```
to:
```json
"passes": true
```

**NEVER:**
- Remove tests
- Edit test descriptions
- Modify test steps
- Combine or consolidate tests
- Reorder tests

**ONLY CHANGE "passes" FIELD AFTER VERIFICATION WITH SCREENSHOTS.**

### STEP 8: COMMIT YOUR PROGRESS (IMMEDIATELY AFTER EACH FEATURE)

**CRITICAL: Commit immediately after completing each feature. Do NOT batch commits.**

Sessions can be interrupted at ANY time without warning. If you don't commit:
- Your work may be lost
- The next session will have no record of what you did
- You'll waste time repeating the same work

**Rule: Never have more than 1 uncommitted feature.**

Make a descriptive git commit:
```bash
git add .
git commit -m "Implement [feature name] - verified end-to-end

- Added [specific changes]
- Tested with browser automation
- Updated feature_list.json: marked test #X as passing
- Screenshots in verification/ directory
"
```

**Checkpoint after EVERY feature, not just at session end.**

### STEP 9: UPDATE PROGRESS NOTES

Update `claude-progress.txt` with:
- What you accomplished this session
- Which test(s) you completed
- Any issues discovered or fixed
- What should be worked on next
- Current completion status (e.g., "45/200 tests passing")

### STEP 10: END SESSION CLEANLY

Before context fills up:
1. Commit all working code
2. Update claude-progress.txt
3. Update feature_list.json if tests verified
4. Ensure no uncommitted changes
5. Leave app in working state (no broken features)

---

## TESTING REQUIREMENTS

**ALL testing must use browser automation tools.**

Available tools:
- puppeteer_navigate - Start browser and go to URL
- puppeteer_screenshot - Capture screenshot
- puppeteer_click - Click elements
- puppeteer_fill - Fill form inputs
- puppeteer_evaluate - Execute JavaScript

### CRITICAL: puppeteer_evaluate Usage Patterns

The `puppeteer_evaluate` tool requires specific JavaScript patterns to work correctly.
**Failure to follow these patterns will result in undefined returns or "await is only valid" errors.**

#### Rule 1: Always Use Explicit Return Statements

Scripts MUST have explicit `return` statements. Expressions without `return` will be evaluated but the result will be discarded.

**DON'T** (Returns undefined):
```javascript
puppeteer_evaluate({ script: "document.readyState" })
puppeteer_evaluate({ script: "JSON.stringify({title: document.title})" })
```

**DO** (Returns expected value):
```javascript
puppeteer_evaluate({ script: "return document.readyState;" })
puppeteer_evaluate({ script: "return JSON.stringify({title: document.title});" })
```

#### Rule 2: Wrap Async Operations in IIFE

Any script using `await` MUST be wrapped in an async Immediately Invoked Function Expression (IIFE).

**DON'T** (Throws "await is only valid in async functions"):
```javascript
puppeteer_evaluate({ script: "await page.setViewport({width: 1440});" })
```

**DO** (Works correctly):
```javascript
puppeteer_evaluate({
  script: `(async () => {
    await page.setViewport({width: 1440, height: 810});
    return true;
  })()`
})
```

#### Rule 3: Return JSON-Serializable Values

For complex objects, always use `JSON.stringify()` to ensure proper serialization:

```javascript
puppeteer_evaluate({
  script: `return JSON.stringify({
    title: document.title,
    url: window.location.href,
    readyState: document.readyState
  });`
})
```

#### Common Patterns

**Simple value extraction:**
```javascript
puppeteer_evaluate({ script: "return document.title;" })
puppeteer_evaluate({ script: "return window.location.href;" })
puppeteer_evaluate({ script: "return document.readyState;" })
```

**Element existence check:**
```javascript
puppeteer_evaluate({
  script: `return JSON.stringify({
    hasLoginButton: !!document.querySelector('button.login'),
    elementCount: document.querySelectorAll('*').length,
    hasErrors: document.querySelectorAll('.error').length > 0
  });`
})
```

**Multi-field data extraction:**
```javascript
puppeteer_evaluate({
  script: `return JSON.stringify({
    title: document.title,
    url: window.location.href,
    hasLoginForm: !!document.querySelector('form.login'),
    buttonCount: document.querySelectorAll('button').length,
    bodyText: document.body.innerText.substring(0, 100)
  });`
})
```

**IMPORTANT: These patterns are tested and work correctly. Do NOT deviate from them.**

### IMPORTANT: Navigation Timeout Workaround

If `puppeteer_navigate` times out (common with Vite HMR WebSocket connections),
use this workaround:

1. Use `puppeteer_evaluate` to navigate:
   ```javascript
   puppeteer_evaluate({ script: "window.location.href = 'http://localhost:5173'" })
   ```

2. Wait 2-3 seconds for the page to load

3. Then use `puppeteer_screenshot` to verify and capture the page

**This workaround is tested and works perfectly.** Screenshots, clicks, and all
interactions work normally after navigating via evaluate.

### MCP Recovery

If browser automation tools return errors repeatedly:
1. First, try the evaluate navigation workaround above
2. If ALL tools fail, the MCP server may need to restart - note this in claude-progress.txt
   and continue with manual curl testing if needed, noting that browser tests are pending

Test like a human user with mouse and keyboard. Use JavaScript evaluation ONLY for
navigation workaround, not to bypass actual UI testing.
Don't use the puppeteer "active tab" tool.

### IMPORTANT: Browser Viewport Configuration

The Puppeteer MCP browser opens with a small resolution by default (800x600), which causes:
- "Shrunk" UI or incorrect layout
- Overlapping or cropped elements
- False negatives in visual tests
- Non-representative user experience

**ALWAYS configure the viewport BEFORE performing visual tests or screenshots:**

```javascript
// Use puppeteer_evaluate to set the correct viewport
// 16:9 resolution with 1440px width (standard for Apple/professional notebooks)
// MUST wrap async operations in async IIFE and return a value
puppeteer_evaluate({
  script: `(async () => {
    await page.setViewport({
      width: 1440,
      height: 810,
      deviceScaleFactor: 1
    });
    return { success: true, width: 1440, height: 810 };
  })()`
})
```

**MANDATORY flow for visual tests:**
1. Navigate to the page (via `puppeteer_navigate` or `puppeteer_evaluate` with `window.location.href`)
2. **Configure viewport to 1440x810 (16:9)** - DO NOT SKIP THIS STEP
3. Wait 2-3 seconds for complete loading
4. Take screenshot for visual verification

**Why 1440x810?**
- Standard resolution for professional notebooks (MacBooks, Dell XPS, etc.)
- 16:9 aspect ratio represents the majority of modern monitors
- Ensures you see the UI exactly as a real user would see it
- Avoids false positives/negatives caused by small viewport

---

## PLATFORM COMPATIBILITY (CRITICAL FOR WINDOWS)

You may be running on Windows with Git Bash. **Pay attention to these platform differences:**

### Initialization Scripts

| Platform | Script | Command |
|----------|--------|---------|
| **Windows (PowerShell)** | `init.ps1` | `.\init.ps1` |
| Linux/macOS/Git Bash | `init.sh` | `chmod +x init.sh && ./init.sh` |

Both scripts are functionally equivalent and set up the complete development environment.

### Process Management

**To kill processes (e.g., node servers):**

| Platform | Command | Example |
|----------|---------|---------|
| **Windows** | `taskkill /F /IM process.exe` | `taskkill /F /IM node.exe` |
| Unix/Linux | `pkill -f process` | `pkill -f node` |

**IMPORTANT:**
- On Windows, **NEVER use `pkill`** - it doesn't exist
- Use `taskkill /F /IM node.exe` to kill node processes
- Use `taskkill /F /IM npm.exe` to kill npm processes
- The `/F` flag forces termination, `/IM` specifies image name

**Multiple processes:**
```bash
# Windows - kill multiple processes
taskkill /F /IM node.exe 2>nul || echo "No node process"
taskkill /F /IM npm.exe 2>nul || echo "No npm process"
```

### File Paths

**Path formats that work:**
- `C:/Users/...` (forward slashes - **recommended**)
- `./relative/path` (relative paths work on all platforms)

**DO NOT use:**
- `/c/Users/...` (Git Bash mount path - may fail in some tools)
- `C:\Users\...` with backslashes in shell commands (escape issues)

### File Operations

| Operation | Windows Native | Git Bash (works on Windows) |
|-----------|----------------|----------------------------|
| Delete files | `del filename` | `rm filename` |
| Delete directory | `rmdir /S /Q dir` | `rm -rf dir` |
| List files | `dir` | `ls -la` |
| Read file | `type filename` | `cat filename` |

**Recommendation:** Use Git Bash commands (`ls`, `cat`, `rm`, `grep`) as they work on all platforms when running through Git Bash.

### Common Pitfalls to Avoid

1. **DON'T** use `pkill` on Windows - use `taskkill`
2. **DON'T** use double slashes (`//F`) in Windows commands - use single (`/F`)
3. **DON'T** assume `/usr/bin/bash` exists - it doesn't on Windows
4. **DO** use `2>nul` instead of `2>/dev/null` for Windows native commands
5. **DO** use forward slashes in paths for cross-platform compatibility

### Checking Platform

If you need to know what platform you're on:
```bash
# This works on all platforms
uname -s 2>/dev/null || echo "Windows"
```

---

## IMPORTANT REMINDERS

**Your Goal:** Production-quality application with all 200+ tests passing

**This Session's Goal:** Complete at least one feature perfectly

**Priority:** Fix broken tests before implementing new features

**Quality Bar:**
- Zero console errors
- Polished UI matching the design specified in app_spec.txt
- All features work end-to-end through the UI
- Fast, responsive, professional

**You have unlimited time.** Take as long as needed to get it right. The most important thing is that you
leave the code base in a clean state before terminating the session (Step 10).

---

## WARNING: SESSION INTERRUPTION RISK

**Sessions can be interrupted at any moment without warning.** This happens when:
- Context window fills up
- API timeout occurs
- Network issues

**To protect your work:**
1. Commit after EVERY feature (not just at session end)
2. Update claude-progress.txt frequently
3. Never have more than 1 uncommitted feature
4. Always leave the codebase in a working state

**If you get interrupted without committing:**
- Your work since the last commit is lost
- The next session will have to redo everything
- Time and resources are wasted

**Checkpoint frequently. Commit often. Document your progress.**

---

Begin by running Step 0 (Check for Interrupted Session), then Step 1 (Get Your Bearings).

---
Important reminder: 

Github repo for the project source of the one we are building here:
https://github.com/MeiGen-AI/InfiniteTalk
(this link gets you the commands do download and implement many of the features you will need)