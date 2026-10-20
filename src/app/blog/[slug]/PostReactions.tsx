import { getLikeCount, hasLiked, listComments } from "@/lib/blog/reactions";
import { getVisitorId } from "@/lib/blog/visitor";
import CommentForm from "./CommentForm";
import LikeButton from "./LikeButton";
import reactions from "./reactions.module.css";

const commentDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "Europe/Istanbul",
});

function CommentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" className={reactions.bubble}>
      <path d="M4 5.5h16v10H9.5L5 19.5v-4H4z" />
    </svg>
  );
}

/** Likes and responses under a post. Streams in after the post body. */
export default async function PostReactions({ postId, slug }: { postId: string; slug: string }) {
  // The count and comments are cached; only "did I like this" is per reader.
  const visitorId = await getVisitorId();
  const [likes, comments, liked] = await Promise.all([
    getLikeCount(postId),
    listComments(postId),
    visitorId ? hasLiked(postId, visitorId) : false,
  ]);

  return (
    <>
      <div className={reactions.bar}>
        <LikeButton slug={slug} liked={liked} count={likes ?? 0} />
        <a href="#responses" className={reactions.action} aria-label="Responses">
          <CommentIcon />
          <span>{comments?.length ?? 0}</span>
        </a>
      </div>

      <section id="responses" aria-labelledby="responses-title" className={reactions.responses}>
        <h2 id="responses-title" className={reactions.title}>
          Responses{comments && comments.length > 0 ? ` (${comments.length})` : ""}
        </h2>

        <CommentForm slug={slug} />

        {comments === null ? (
          <p className={reactions.hint}>Responses couldn&apos;t be loaded right now.</p>
        ) : (
          <ol className={reactions.list}>
            {comments.map((comment) => (
              <li key={comment.id} className={reactions.comment}>
                <p className={reactions.meta}>
                  <span className={reactions.author}>{comment.authorName}</span>
                  <time dateTime={comment.createdAt}>
                    {commentDate.format(new Date(comment.createdAt))}
                  </time>
                </p>
                <p className={reactions.body}>{comment.body}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

/** Same height as the bar, so the page doesn't jump when reactions arrive. */
export function ReactionsFallback() {
  return (
    <div className={reactions.bar} aria-hidden="true">
      <span className={reactions.action} data-placeholder>
        <svg width="15" height="15" viewBox="0 0 24 24" className={reactions.heart}>
          <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2Z" />
        </svg>
      </span>
      <span className={reactions.action} data-placeholder>
        <CommentIcon />
      </span>
    </div>
  );
}
