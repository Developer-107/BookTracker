import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import axios from "axios";
import methodOverride from "method-override";



const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(methodOverride("_method"));


const { Pool } = pg;

const pool = new Pool({
        host: "localhost",
        user: "postgres",
        password: "YourPassword",
        database: "bookproject",
        port: 5432,
    }
);

app.get("/", async (req, res) => {

    const PreBookList = await pool.query("SELECT * FROM booklist");

    const bookList = PreBookList.rows;

    res.render("index.ejs", {
        booklist: bookList,
    });
});

app.get("/add", (req, res) => {
    res.render("addBook.ejs", {book:null});
});

app.post("/add", async (req, res) => {
    var title = req.body.title;
    var dateRead = req.body.dateRead;
    var rating = req.body.rating;
    var description = req.body.description;
    var author = req.body.author;

    var response = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}`);
    var data = await response.json();

    try{
    console.log(data);} catch (err){
        console.log(err);
    }

    const dataDocs = data.docs[0];
    let coverUrl = null;

    if (dataDocs.isbn && dataDocs.isbn.length > 0) {
        // Use first ISBN if available
        coverUrl = `https://covers.openlibrary.org/b/isbn/${dataDocs.isbn[0]}-M.jpg`;
    } else if (dataDocs.cover_edition_key) {
        // Fall back to OLID (cover edition key)
        coverUrl = `https://covers.openlibrary.org/b/olid/${dataDocs.cover_edition_key}-M.jpg`;
    } else {
        console.log("No ISBN or cover edition key found for this book.");
        return null;
    }


    await pool.query("INSERT INTO booklist (title, read_date, rating, author, description, image_url) VALUES ($1, $2, $3, $4, $5, $6)",
        [title, dateRead, rating, author, description, coverUrl]);

    res.redirect("/");
});

app.get("/add/:id", async (req, res) => {

    var id = req.params.id
    var bookRow = await pool.query("SELECT * FROM booklist WHERE id=$1", [id]);
    var book = bookRow.rows[0];


    res.render("addBook.ejs", {
        book: book,
    });

});

app.patch("/add/:id", async (req, res) => {
    var id = req.params.id;
    var title = req.body.title;
    var dateRead = req.body.dateRead;
    var rating = req.body.rating;
    var description = req.body.description;
    var author = req.body.author;

    await pool.query("UPDATE booklist SET title = ($1), read_date = ($2), rating = ($3), description = ($4), author = ($5)  WHERE id=$6",
        [title, dateRead, rating, description, author, id]);

    res.redirect("/");
});

app.get("/delete/:id", async (req, res) => {
    var id = req.params.id;

    await pool.query("DELETE FROM booklist WHERE id=$1", [id]);
    res.redirect("/");
});




app.listen(port, () => {
    console.log(`Server started on port ${port}`);
});