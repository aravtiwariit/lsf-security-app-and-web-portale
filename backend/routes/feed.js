const express = require('express');
const router = express.Router();
const Feed = require('../models/Feed');
const AppNotification = require('../models/AppNotification');
const { auth } = require('../middleware/auth');

// Get all posts
router.get('/', auth, async (req, res) => {
  try {
    const posts = await Feed.find()
      .populate('userId', 'name profilePhoto role assignedClient')
      .populate('assignedClient', 'buildingName')
      .populate('comments.userId', 'name profilePhoto')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Create post
router.post('/', auth, async (req, res) => {
  try {
    const { photo, caption, location, assignedClient } = req.body;
    const post = new Feed({
      userId: req.user._id,
      photo,
      caption,
      location,
      assignedClient: assignedClient || req.user.assignedClient,
    });
    await post.save();
    await post.populate('userId', 'name profilePhoto role');

    if (req.user.role !== 'admin') {
      await AppNotification.create({
        type: 'feed_post',
        title: 'New feed post',
        body: `${req.user.name} posted on the team feed`,
        forAdmin: true,
        fromUserId: req.user._id,
        meta: { postId: post._id, authorName: req.user.name },
      });
    }

    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Like/unlike post
router.post('/:id/like', auth, async (req, res) => {
  try {
    const post = await Feed.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const likeIndex = post.likes.indexOf(req.user._id);
    if (likeIndex > -1) post.likes.splice(likeIndex, 1);
    else post.likes.push(req.user._id);

    await post.save();
    res.json({ likes: post.likes.length, liked: likeIndex === -1 });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Add comment
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const post = await Feed.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ userId: req.user._id, text: req.body.text });
    await post.save();
    await post.populate('comments.userId', 'name profilePhoto');
    res.json(post.comments);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete post
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Feed.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    await Feed.findByIdAndDelete(req.params.id);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
