import { Link } from "react-router";
import { Layout } from "../Layout";
import { usePageMeta } from "../usePageMeta";
import boardImage from "./board.webp";
import photoImage from "./photo.webp";
import "./home.css";

const sample = "2026-08-17_IMG_20260817_232701878_MP";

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
            <img src={photoImage} width={640} height={640} alt="A Ricochet Robots board photographed from above" />
            <span className="arrow" aria-hidden="true">
              →
            </span>
            <img
              src={boardImage}
              width={640}
              height={640}
              alt="The same board read by the reader, with the route and the robots drawn"
            />
          </figure>

          <div className="about">
            <h2>Vision</h2>
            <p>
              Photograph the board and get the shortest route. Walls, robots, mirrors and the target are read from the
              photo in your browser, and nothing is uploaded.
            </p>
            <div className="actions">
              <Link className="primary" to="/vision">
                Open the reader
              </Link>
              <Link className="secondary" to={`/vision?sample=${sample}`}>
                Try a sample
              </Link>
            </div>
          </div>
        </article>
      </main>
    </Layout>
  );
}
