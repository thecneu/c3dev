# Theme Group Inline Editing Design

**Context**

Growth Themes already supports managed child groups under a theme, but groups are create-only. The manager also renders group labels with the same title-cased formatting used elsewhere, which makes the table feel inconsistent with the lowercase taxonomy style in this specific view.

**Approved Interaction**

- In the Growth Themes manager only, group labels render lowercase in view mode.
- View mode shows only text for existing groups. There are no persistent rename or delete buttons.
- Clicking a group label enters inline edit mode for that group.
- Edit mode shows an input, a save action, and a trash action.
- `Enter` saves.
- `Escape` exits edit mode without applying changes.
- Saving with no changes exits edit mode without issuing a rename.
- Delete is only available while editing that group.

**Backend Requirements**

- Groups need first-class rename and delete operations.
- Renaming must preserve the existing group identity so ticker and watchlist assignments remain intact.
- Deleting a group should clear `group_id` from linked ticker taxonomy rows and watchlist rows while keeping the parent theme assignment.

**Why This Approach**

- It keeps the default table visually quiet.
- It avoids accidental deletes from text clicks.
- It preserves group identity for existing assignments.
- It limits the lowercase presentation choice to the one view that benefits from it, without changing holdings/watchlist display conventions.
