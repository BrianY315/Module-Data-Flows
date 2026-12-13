const myLibrary = [];

window.addEventListener("load", function () {
  const titleInput = document.getElementById("title");
  const authorInput = document.getElementById("author");
  const pagesInput = document.getElementById("pages");
  const readInput = document.getElementById("check");
  const bookForm = document.getElementById("book-form");

  bookForm.addEventListener("submit", submitBook);
  populateStorage();
  render();

  function submitBook(event) {
    event.preventDefault();

    const bookTitle = titleInput.value.trim();
    const bookAuthor = authorInput.value.trim();
    const pageText = pagesInput.value.trim();

    if (bookTitle === "" || bookAuthor === "" || pageText === "") {
      alert("Please fill all fields!");
      return;
    }

    const pageCount = Number(pageText);
    if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
      alert("Please enter a valid positive whole number of pages!");
      return;
    }

    const book = new Book(bookTitle, bookAuthor, pageCount, readInput.checked);
    myLibrary.push(book);
    render();
  }
});

function populateStorage() {
  if (myLibrary.length === 0) {
    const book1 = new Book("Robison Crusoe", "Daniel Defoe", 252, true);
    const book2 = new Book(
      "The Old Man and the Sea",
      "Ernest Hemingway",
      127,
      true
    );
    myLibrary.push(book1);
    myLibrary.push(book2);
  }
}

function Book(title, author, pages, check) {
  this.title = title;
  this.author = author;
  this.pages = pages;
  this.check = check;
}

function render() {
  const table = document.getElementById("display");
  table.tBodies[0].replaceChildren();
  const length = myLibrary.length;
  for (let i = 0; i < length; i++) {
    const row = table.insertRow(1);
    const titleCell = row.insertCell(0);
    const authorCell = row.insertCell(1);
    const pagesCell = row.insertCell(2);
    const wasReadCell = row.insertCell(3);
    const deleteCell = row.insertCell(4);
    titleCell.textContent = myLibrary[i].title;
    authorCell.textContent = myLibrary[i].author;
    pagesCell.textContent = myLibrary[i].pages;

    const readButton = document.createElement("button");
    readButton.className = "btn btn-success";
    wasReadCell.appendChild(readButton);
    readButton.textContent = myLibrary[i].check ? "Yes" : "No";

    readButton.addEventListener("click", function () {
      myLibrary[i].check = !myLibrary[i].check;
      render();
    });

    const deleteButton = document.createElement("button");
    deleteCell.appendChild(deleteButton);
    deleteButton.className = "btn btn-warning";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", function () {
      const deletedTitle = myLibrary[i].title;
      myLibrary.splice(i, 1);
      render();
      alert(`You've deleted title: ${deletedTitle}`);
    });
  }
}
