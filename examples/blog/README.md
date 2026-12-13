# Blog

Run `pnpm cli example` from the repository root and choose `blog`. Select **View posts** to open the post list, then create, edit, or delete a post.

The home page uses `IndexController`. `PostsController` provides the list, create, edit, and delete actions. `ArchivesController.indexAction` shows a read-only list of all post titles. Posts are saved as Markdown files under `workspace/posts/`. The post index expands the most recently updated post and shows up to five more in collapsed sections. **View more** opens Archives. Post bodies render with the UI package’s Markdown component.
