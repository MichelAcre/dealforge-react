import styles from "./Footer.module.css";

import HomeIcon from "@mui/icons-material/Home";
import GroupsIcon from "@mui/icons-material/Groups";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";

import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";

import GitHubIcon from "@mui/icons-material/GitHub";
import InstagramIcon from "@mui/icons-material/Instagram";
import YouTubeIcon from "@mui/icons-material/YouTube";

import DescriptionIcon from "@mui/icons-material/Description";
import GavelIcon from "@mui/icons-material/Gavel";

import logo from "../../../assets/img/deal-forgelogo.png";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.topSection}>
        {/* Coluna 1: Navegação */}
        <div className={styles.column}>
          <h2 className={styles.heading}>Navegue</h2>

          <a href="#inicio" className={styles.item}>
            <HomeIcon />
            <span>Início</span>
          </a>

          <a href="#sobre" className={styles.item}>
            <GroupsIcon />
            <span>Sobre Nós</span>
          </a>

          <a href="#jogos" className={styles.item}>
            <SportsEsportsIcon />
            <span>Voltar aos Jogos</span>
          </a>

          <a href="#suporte" className={styles.item}>
            <SupportAgentIcon />
            <span>Suporte</span>
          </a>
        </div>

        <div className={styles.divider} />

        {/* Coluna 2: Contato */}
        <div className={styles.column}>
          <h2 className={styles.heading}>Contato</h2>

          <a href="mailto:contato@dealforge.com" className={styles.item}>
            <EmailIcon />
            <span>contato@dealforge.com</span>
          </a>

          <a href="tel:+5514987654321" className={styles.item}>
            <PhoneIcon />
            <span>(14) 98765-4321</span>
          </a>

          <div className={`${styles.item} ${styles.staticItem}`}>
            <LocationOnIcon />
            <span>Jaú, SP - Brasil</span>
          </div>
        </div>

        <div className={styles.divider} />

        {/* Coluna 3: Logo */}
        <div className={styles.logoArea}>
          <img src={logo} alt="DealForge — Forging Smarter Deals" />
        </div>

        <div className={styles.divider} />

        {/* Coluna 4: Redes Sociais e Legal */}
        <div className={styles.column}>
          <h2 className={styles.heading}>Siga-Nos!</h2>

          <div className={styles.socials}>
            <a
              href="https://github.com/MichelAcre/dealforge-react"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <GitHubIcon />
            </a>

            <a
              href="https://www.instagram.com/enzohnicoletti/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <InstagramIcon />
            </a>

            <a
              href="https://www.youtube.com/@Biel_365"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
            >
              <YouTubeIcon />
            </a>
          </div>

          <h2 className={`${styles.heading} ${styles.linksTitle}`}>
            Legal
          </h2>

          <a href="#privacidade" className={styles.item}>
            <DescriptionIcon />
            <span>Política de Privacidade</span>
          </a>

          <a href="#termos" className={styles.item}>
            <GavelIcon />
            <span>Termos de Uso</span>
          </a>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <span>
          © 2026 <strong className={styles.unownBrand}>DEALFORGE</strong> — Todos os direitos reservados.
        </span>
      </div>
    </footer>
  );
}