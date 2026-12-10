import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, Trash2, ShieldCheck, Paperclip, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function ForumModeration() {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(null);

  const { data: posts = [] } = useQuery({
    queryKey: ['adminPosts'],
    queryFn: () => base44.entities.ForumPost.list('-created_date', 200),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['adminComments'],
    queryFn: () => base44.entities.Comment.list('-created_date', 500),
  });

  const purgePost = useMutation({
    mutationFn: async (postId) => {
      await base44.entities.Comment.deleteMany({ post_id: postId });
      await base44.entities.ForumPost.delete(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminPosts'] });
      queryClient.invalidateQueries({ queryKey: ['adminComments'] });
      queryClient.invalidateQueries({ queryKey: ['forumPosts'] });
      toast.success('تم حذف البوست وتعليقاته');
    },
  });

  const purgeComment = useMutation({
    mutationFn: (id) => base44.entities.Comment.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminComments'] });
      toast.success('تم حذف التعليق');
    },
  });

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        كل المنشورات والملفات والتعليقات في مكان واحد — {posts.length} منشور · {comments.length} تعليق
      </p>

      {posts.map((p) => {
        const postComments = comments.filter((c) => c.post_id === p.id);
        const isOpen = expanded === p.id;
        return (
          <Card key={p.id} className="p-3">
            <div className="flex items-start gap-3">
              <button
                onClick={() => setExpanded(isOpen ? null : p.id)}
                className="flex-1 min-w-0 text-left"
                aria-expanded={isOpen}
                aria-label={`تفاصيل ${p.title}`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-medium truncate">{p.title}</h3>
                  <Badge variant="secondary" className="text-xs capitalize">{p.category}</Badge>
                  {p.security_verified && (
                    <Badge className="text-[10px] gap-1 bg-accent/15 text-accent border-0">
                      <ShieldCheck className="w-3 h-3" /> AI verified
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {p.author_name || 'Admin'} · {p.created_date && format(new Date(p.created_date), 'MMM d, yyyy')} ·
                  <MessageSquare className="w-3 h-3 inline mx-1" />{postComments.length}
                </p>
              </button>
              <ChevronDown className={`w-4 h-4 mt-1 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => purgePost.mutate(p.id)}
                aria-label={`حذف المنشور ${p.title}`}
              >
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </Button>
            </div>

            {isOpen && (
              <div className="mt-3 pt-3 border-t border-border space-y-3">
                <p className="text-sm whitespace-pre-wrap">{p.content}</p>
                {p.file_url && (
                  <a href={p.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                    <Paperclip className="w-3 h-3" /> {p.attachment_name || 'مرفق'}
                  </a>
                )}
                <div className="space-y-1.5">
                  {postComments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">لا تعليقات</p>
                  ) : (
                    postComments.map((c) => (
                      <div key={c.id} className="flex items-start gap-2 p-2 rounded-md bg-muted/50">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium">{c.author_name}</p>
                          <p className="text-sm break-words">{c.content}</p>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => purgeComment.mutate(c.id)} aria-label="حذف التعليق">
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}