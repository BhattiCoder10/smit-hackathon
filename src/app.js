// Get forms (they may not exist on all pages)
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// Get users from localStorage or create empty array
let users = JSON.parse(localStorage.getItem("users")) || [];

// ---------------------
// REGISTER FORM LOGIC
// ---------------------
if (registerForm) {
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();

    // Get form values
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Basic validations
    if (!name || !email || !password || !confirmPassword) {
      alert("Please fill all fields!");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    // Check if email already exists
    if (users.some((u) => u.email === email)) {
      alert("Email already registered!");
      return;
    }

    // Create user object and save to localStorage
    const user = { name, email, password };
    users.push(user);
    localStorage.setItem("users", JSON.stringify(users));

    alert("Registration successful! Now login.");
    registerForm.reset();

    // Redirect to login page
    window.location.href = "login.html";
  });
}

// ---------------------
// LOGIN FORM LOGIC
// ---------------------
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
      alert("Please enter email and password!");
      return;
    }

    // Check user credentials
    const user = users.find((u) => u.email === email && u.password === password);

    if (!user) {
      alert("Invalid Email or Password!");
      return;
    }

    // Save current user in localStorage
    localStorage.setItem("currentUser", JSON.stringify(user));

    alert("Login successful!");
    window.location.href = "home.html"; // Redirect to home page
  });
}

// home.js - Updated: uses FileReader -> DataURL so media persists after reload

const postText = document.getElementById("postText");
const fileInput = document.getElementById("fileInput");
const postBtn = document.getElementById("postBtn");
const postsContainer = document.getElementById("postsContainer");
const searchInput = document.getElementById("searchInput");

let posts = JSON.parse(localStorage.getItem("posts")) || [];
renderPosts();

// ----- Add new post -----
postBtn.addEventListener("click", () => {
  const text = postText.value.trim();
  const file = fileInput.files[0];

  if (!text && !file) {
    alert("Write something or choose a file to post.");
    return;
  }

  // Optional: limit file size to avoid localStorage quota issues (5 MB here)
  if (file && file.size > 5 * 1024 * 1024) {
    alert("File too large. Please choose a file smaller than 5MB.");
    return;
  }

  // Build post object (media will be filled later if there's a file)
  const newPost = {
    id: Date.now().toString(),
    text,
    media: "",       // data URL
    mediaType: "",   // "image" | "video" | ""
    likes: 0,
    comments: [],
    timeISO: new Date().toISOString()
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const dataUrl = e.target.result;
      newPost.media = dataUrl;
      newPost.mediaType = file.type.startsWith("video") ? "video" : "image";
      posts.unshift(newPost);
      saveAndRender();
      clearInputs();
    };
    reader.onerror = function () {
      alert("Failed to read the file.");
    };
    reader.readAsDataURL(file);
  } else {
    posts.unshift(newPost);
    saveAndRender();
    clearInputs();
  }
});

function clearInputs() {
  postText.value = "";
  fileInput.value = "";
}

// ----- Render posts -----
function renderPosts(filtered = null) {
  const list = filtered || posts;
  postsContainer.innerHTML = "";

  if (!list.length) {
    postsContainer.innerHTML = `<p class="text-center text-gray-500">No posts yet.</p>`;
    return;
  }

  list.forEach((post) => {
    const outer = document.createElement("div");
    outer.className = "bg-white p-4 rounded-lg shadow";

    // format time nicely (local)
    const timeStr = new Date(post.timeISO).toLocaleString();

    // media html
    let mediaHTML = "";
    if (post.media) {
      if (post.mediaType === "image") {
        mediaHTML = `<img src="${post.media}" alt="post-image" class="mt-3 rounded w-full">`;
      } else if (post.mediaType === "video") {
        mediaHTML = `<video controls class="mt-3 rounded w-full"><source src="${post.media}"></video>`;
      }
    }

    // comments HTML
    const commentsHTML = post.comments.length
      ? post.comments.map(c => `<p class="text-sm bg-gray-100 p-2 rounded mt-1">• ${escapeHtml(c)}</p>`).join("")
      : "";

    outer.innerHTML = `
      <p class="text-gray-800">${escapeHtml(post.text)}</p>
      ${mediaHTML}
      <p class="text-xs text-gray-500 mt-2">${timeStr}</p>

      <div class="flex items-center space-x-3 mt-3">
        <button class="likeBtn px-3 py-1 bg-blue-500 text-white rounded" data-id="${post.id}">Like (${post.likes})</button>
        <button class="deleteBtn px-3 py-1 bg-red-500 text-white rounded" data-id="${post.id}">Delete</button>
      </div>

      <div class="mt-3">
        <input class="commentInput w-full border p-2 rounded" placeholder="Write a comment..." data-id="${post.id}">
        <div class="mt-2 commentList">${commentsHTML}</div>
      </div>
    `;

    postsContainer.appendChild(outer);
  });

  attachPostEventHandlers();
}

// ----- Attach handlers for like/delete/comment inputs -----
function attachPostEventHandlers() {
  // Like buttons
  document.querySelectorAll(".likeBtn").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const p = posts.find(x => x.id === id);
      if (p) {
        p.likes++;
        saveAndRender();
      }
    };
  });

  // Delete buttons
  document.querySelectorAll(".deleteBtn").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      if (!confirm("Delete this post?")) return;
      posts = posts.filter(x => x.id !== id);
      saveAndRender();
    };
  });

  // Comment inputs: add comment on Enter
  document.querySelectorAll(".commentInput").forEach(input => {
    input.onkeypress = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const id = input.dataset.id;
        const text = input.value.trim();
        if (!text) return;
        const p = posts.find(x => x.id === id);
        if (p) {
          p.comments.push(text);
          input.value = "";
          saveAndRender();
        }
      }
    };
  });
}

// ----- Save & re-render -----
function saveAndRender() {
  try {
    localStorage.setItem("posts", JSON.stringify(posts));
  } catch (err) {
    console.error("Failed to save posts:", err);
    alert("Saving failed (storage full?). Try smaller files or fewer posts.");
  }
  renderPosts();
}

// ----- Search / filter -----
if (searchInput) {
  searchInput.addEventListener("input", function () {
    const q = this.value.trim().toLowerCase();
    if (!q) {
      renderPosts();
      return;
    }
    const filtered = posts.filter(p => (p.text || "").toLowerCase().includes(q));
    renderPosts(filtered);
  });
}

// ----- Utility: escape HTML to avoid very basic XSS in inputs -----
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
