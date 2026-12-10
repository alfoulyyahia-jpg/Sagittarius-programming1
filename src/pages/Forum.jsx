import React, { useState } from 'react';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, MessageSquare, Send, Filter, Loader2, User, ShieldCheck, Plus, Trash2 } from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import useAuthorizedAdmins from '@/hooks/useAuthorizedAdmins';
import PostComposer from '@/components/forum/PostComposer';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function Forum() {
  const { t } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');
  const [selectedPost, setSelectedPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const { admins } = useAuthorizedAdmins();
  const isAdmin = !!user?.email && admins.includes(String(user.email).toLowerCase());

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['forumPosts'],
    queryFn: () => base44.entities.ForumPost.list('-created_date', 100),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', selectedPost?.id],
    queryFn: () => base44.entities.Comment.filter({ post_id: selectedPost.id }, 'created_date', 100),
    enabled: !!selectedPost,
  });

  const commentMutation = useMutation({
    mutationFn: (data) => base44.entities.Comment.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', selectedPost?.id] });
      setCommentText('');
      toast.success('تمت إضافة التعليق');
    },
  });

  const deleteComment = useMutation({
    mutationFn: (id) => base44.entities.Comment.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comments', selectedPost?.id] }),
  });

  const addComment = () => {
    if (!commentText.trim()) return;
    commentMutation.mutate({
      post_id: selectedPost.id,
      content: commentText,
      author_name: user?.full_name || 'User',
      author_email: user?.email,
    });
  };

  const filteredPosts = filter === 'all' ? posts : posts.filter((p) => p.category === filter);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">{t('forum')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('general')}</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {user && (
        <div className="space-y-3">
          <Button variant={showComposer ? 'secondary' : 'default'} className="gap-2" onClick={() => setShowComposer((v) => !v)}>
            <Plus className="w-4 h-4" /> {showComposer ? 'إغلاق المحرر' : t('newPost')}
          </Button>
          <AnimatePresence>
            {showComposer && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              >
                <PostComposer
                  user={user}
                  onPublished={() => {
                    queryClient.invalidateQueries({ queryKey: ['forumPosts'] });
                    setShowComposer(false);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {selectedPost ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Button variant="ghost" className="mb-4" onClick={() => setSelectedPost(null)}>← {t('back')}</Button>
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge variant="secondary" className="capitalize">{selectedPost.category}</Badge>
              {selectedPost.security_verified && (
                <Badge className="gap-1 bg-accent/15 text-accent border-0"><ShieldCheck className="w-3 h-3" /> verified</Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {selectedPost.created_date && format(new Date(selectedPost.created_date), 'MMM d, yyyy')}
              </span>
            </div>
            <h2 className="text-xl font-bold mb-2">{selectedPost.title}</h2>
            <p className="text-sm text-muted-foreground mb-1">by {selectedPost.author_name || 'Admin'}</p>
            <p className="whitespace-pre-wrap mt-4">{selectedPost.content}</p>
            {selectedPost.file_url && (
              <div className="mt-4">
                {/\.(png|jpe?g|webp)$/i.test(selectedPost.attachment_name || selectedPost.file_url) && (
                  <img
                    src={selectedPost.file_url}
                    alt={selectedPost.attachment_name || 'attachment'}
                    className="max-w-full rounded-lg"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
                <a href={selectedPost.file_url} target="_blank" rel="noopener noreferrer" className="text-primary text-sm hover:underline mt-2 block">
                  {selectedPost.attachment_name || 'View attachment'}
                </a>
              </div>
            )}
          </Card>

          <div className="mt-6 space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> {t('comments')} ({comments.length})
            </h3>
            <AnimatePresence>
              {comments.map((c) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-3 h-3 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{c.author_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.created_date && format(new Date(c.created_date), 'MMM d')}
                      </span>
                      {(isAdmin || c.created_by === user?.email) && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="ml-auto h-6 w-6"
                          onClick={() => deleteComment.mutate(c.id)}
                          aria-label="حذف التعليق"
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      )}
                    </div>
                    <p className="text-sm ml-8 whitespace-pre-wrap break-words">{c.content}</p>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="flex gap-2">
              <Input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t('addComment')}
                onKeyDown={(e) => e.key === 'Enter' && addComment()}
              />
              <Button onClick={addComment} disabled={commentMutation.isPending} size="icon" aria-label="إرسال التعليق">
                {commentMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-center py-10"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
          ) : filteredPosts.length === 0 ? (
            <p className="text-center text-muted-foreground py-10">{t('noData')}</p>
          ) : (
            filteredPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              >
                <Card
                  className="p-4 cursor-pointer hover:shadow-lg transition-all hover:-translate-y-0.5"
                  onClick={() => setSelectedPost(post)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-medium truncate">{post.title}</h3>
                        <Badge variant="secondary" className="text-xs capitalize">{post.category}</Badge>
                        {post.security_verified && <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-label="AI verified" />}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{post.content}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {post.author_name || 'Admin'} · {post.created_date && format(new Date(post.created_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      )}
    </div>
  );
}