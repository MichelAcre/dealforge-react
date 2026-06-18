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
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import YouTubeIcon from "@mui/icons-material/YouTube";

import DescriptionIcon from "@mui/icons-material/Description";
import GavelIcon from "@mui/icons-material/Gavel";

import logo from "../../../assets/img/deal-forgelogo.png";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.topSection}>
        {/* Navegação */}
        <div className={styles.column}>
          <h2>Navegue</h2>

          <div className={styles.item}>
            <HomeIcon />
            <span>Início</span>
          </div>

          <div className={styles.item}>
            <GroupsIcon />
            <span>Sobre Nós</span>
          </div>

          <div className={styles.item}>
            <SportsEsportsIcon />
            <span>Voltar aos Jogos</span>
          </div>

          <div className={styles.item}>
            <SupportAgentIcon />
            <span>Suporte</span>
          </div>
        </div>

        <div className={styles.divider}></div>

        {/* Contato */}
        <div className={styles.column}>
          <h2>Contato</h2>

          <div className={styles.item}>
            <EmailIcon />
            <a href="mailto:contato@dealforge.com">contato@dealforge.com</a>
          </div>

          <div className={styles.item}>
            <PhoneIcon />
            <a href="tel:+5514987654321">(14) 98765-4321</a>
          </div>

          <div className={styles.item}>
            <LocationOnIcon />
            <span>São Paulo, SP - Brasil, Jaú</span>
          </div>
        </div>

        {/* Logo */}
        <div className={styles.logoArea}>
          <img src={logo} alt="DealForge" />
        </div>

        <div className={styles.divider}></div>

        {/* Redes e links */}
        <div className={styles.column}>
          <h2>Siga-Nos!</h2>

          <div className={styles.socials}>
            <a
              href="https://github.com/MichelAcre/dealforge-react"
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon />
            </a>
            
            <InstagramIcon />
            <LinkedInIcon />
            <YouTubeIcon />
          </div>

          <h2 className={styles.linksTitle}>Links Importantes</h2>

          <div className={styles.item}>
            <DescriptionIcon />
            <span>Política de Privacidade</span>
          </div>

          <div className={styles.item}>
            <GavelIcon />
            <span>Termos de Uso</span>
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <span>© 2026 DealForge. Todos os Direitos Reservados</span>
      </div>
    </footer>
  );
}
