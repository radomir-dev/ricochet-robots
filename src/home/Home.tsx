import { Link } from "react-router";
import { Layout } from "../Layout";
import { usePageMeta } from "../usePageMeta";
import boardImage from "./board.webp";
import photoImage from "./photo.webp";
import rawImage from "./raw.webp";
import "./home.css";

export function Home() {
  usePageMeta({
    title: "Ricochet Robots — projects",
    icon: "favicon.svg",
    theme: "#f4efe4",
    description: "Things built around the Ricochet Robots board game.",
  });

  return (
    <Layout measure="wide" credit>
      <main>
        <h1>Projects</h1>

        <article className="project">
          <figure className="pair">
            <img
              src={rawImage}
              width={640}
              height={640}
              alt="A Ricochet Robots board on a table, photographed at an angle"
            />
            <span className="arrow" aria-hidden="true">
              →
            </span>
            <img
              src={photoImage}
              width={640}
              height={640}
              alt="The same photograph with the board's corners found and straightened"
            />
            <span className="arrow" aria-hidden="true">
              →
            </span>
            <img
              src={boardImage}
              width={640}
              height={640}
              alt="The board read from the photo, with walls, robots, mirrors and the target drawn"
            />
          </figure>

          <div className="about">
            <div>
              <h2>Vision</h2>
              <p>
                Photograph the board and get the shortest route. The corners are found on their own, then walls, robots,
                mirrors and the target are read from the photo in your browser, and nothing is uploaded.
              </p>
            </div>
            <Link className="primary" to="/vision">
              Give it a try
            </Link>
          </div>
        </article>
      </main>
    </Layout>
  );
}
